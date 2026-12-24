/* Ablauf der Lobby auf der Seite der Lehrkraft. Arbeitet nur über den Speicher (demo oder SharePoint):
   alle(liste, filter) · neu(liste, felder) · setzen(liste, id, felder) · weg(liste, id) · jetzt() */
import { erlaubteNiveaus, testZiehen, auswerten, neuerCode, phaseHeute, vorgabeLesen, ausNiveauA } from './regeln.js';
export const KULANZ = 30e3; // so lange wartet das Dashboard nach Zeitende auf die Abgabe des iPads
const AUFRAEUMEN = 10 * 6e4;
export const json = (s, sonst) => { try { return JSON.parse(s) ?? sonst; } catch { return sonst; } };

async function freieNiveaus(sp, l) {
  const [v, c] = await Promise.all([sp.alle('KN_Ergebnisse', { SchuelerId: l.SchuelerId }), sp.alle('KN_Config')]);
  return erlaubteNiveaus(v.filter(x => x.Plan === l.Plan)).filter(n => c.some(x => x.Plan === l.Plan && x.Niveau === n && x.Aktiv !== false));
}

// Regelmäßig aufrufen: beantwortet neue Anmeldungen, wertet Abgaben aus, räumt auf
export async function verarbeiten(sp, klasse) {
  const fehler = [];
  for (const l of await sp.alle('KN_Lobby', { Klasse: klasse })) {
    try {
      if (l.Status === 'angemeldet') await sp.setzen('KN_Lobby', l.id, { ErlaubteNiveaus: (await freieNiveaus(sp, l)).join(';'), Status: 'niveauwahl' });
      else if (l.Status === 'abgegeben' || (l.Status === 'freigegeben' && sp.jetzt() > Date.parse(l.Ende) + KULANZ)) await auswertenUndSpeichern(sp, l);
      else if (l.Status === 'ausgewertet' && sp.jetzt() > Date.parse(l.geaendert) + AUFRAEUMEN) await sp.weg('KN_Lobby', l.id);
    } catch (e) { fehler.push(`${l.Title}: ${e.message}`); }
  }
  return fehler;
}

// stift: Rechenweg auf dem iPad statt auf Papier. Steht am Test, damit Umschalten keinen laufenden Test ändert. Bisher nur in der Demo.
export async function freigeben(sp, id, { stift = false } = {}) {
  const art = stift ? { Stift: true } : {};
  const lobby = await sp.alle('KN_Lobby'), l = lobby.find(x => x.id === id);
  if (!l || l.Status !== 'bereit') throw new Error('Dieser Eintrag ist nicht mehr bereit.');
  if (lobby.some(x => x.id !== id && x.SchuelerId === l.SchuelerId && x.Status !== 'ausgewertet')) throw new Error(`${l.Title} ist doppelt angemeldet. Bitte einen Eintrag entfernen.`);
  // Die Sperre gilt hier, nicht auf dem iPad
  const frei = await freieNiveaus(sp, l);
  if (!frei.includes(l.Niveau)) {
    await sp.setzen('KN_Lobby', id, { ErlaubteNiveaus: frei.join(';'), Niveau: null, Status: 'niveauwahl' });
    throw new Error(`${l.Title} darf Niveau ${l.Niveau} gerade nicht machen und muss neu wählen.`);
  }
  const [config, phasen, pool, ergebnisse] = await Promise.all([sp.alle('KN_Config'), sp.alle('KN_Phasen'), sp.alle('KN_Aufgaben', { Plan: l.Plan }), sp.alle('KN_Ergebnisse')]);
  const c = config.find(x => x.Plan === l.Plan && x.Niveau === l.Niveau), phase = phaseHeute(phasen, sp.jetzt());
  if (!phase?.Minuten) throw new Error('Für heute ist in KN_Phasen kein Zeitlimit eingetragen.');
  const { test, fragen } = testZiehen(pool.filter(a => a.Niveau === l.Niveau), c.AnzahlFragen, Math.random, vorgabeLesen(c.Zusammensetzung), ausNiveauA(config, pool, l.Plan));
  const code = neuerCode(new Set(ergebnisse.map(e => e.Title))), start = sp.jetzt(), ende = new Date(start + phase.Minuten * 6e4).toISOString();
  // Erst der Test mit Lösungen (nur Lehrkräfte), dann die Fragen fürs iPad
  await sp.neu('KN_Ergebnisse', { Title: code, SchuelerId: l.SchuelerId, Anzeigename: l.Title, Klasse: l.Klasse, Plan: l.Plan, Niveau: l.Niveau,
    Start: new Date(start).toISOString(), Abgabe: null, AnzahlGesamt: test.length, Bestanden: false, Gewertet: true, LobbyId: String(id),
    Test: JSON.stringify({ grenze: c.Bestehensgrenze, ende, fragen: test }), Bemerkung: '', ...art });
  await sp.setzen('KN_Lobby', id, { Fragen: JSON.stringify(fragen), Antworten: '[]', Ende: ende, Code: code, ...art, Status: 'freigegeben' });
}

const ergebnisZu = async (sp, l) => (await sp.alle('KN_Ergebnisse', { LobbyId: String(l.id) })).find(e => e.Title === l.Code);
async function auswertenUndSpeichern(sp, l) {
  const e = await ergebnisZu(sp, l);
  if (!e) throw new Error('Zu diesem Test fehlt der Eintrag in KN_Ergebnisse.');
  const t = json(e.Test), antworten = json(l.Antworten, []), r = auswerten(t.fragen, antworten, t.grenze), ende = Date.parse(t.ende);
  const abgabe = l.Status === 'abgegeben' ? Date.parse(l.geaendert) : ende;
  const bemerkung = l.Status !== 'abgegeben' ? 'Zeit abgelaufen, ohne Abgabe gewertet' : abgabe > ende + KULANZ ? 'Nach Ablauf der Zeit abgegeben' : '';
  await sp.setzen('KN_Ergebnisse', e.id, { Abgabe: new Date(abgabe).toISOString(), AnzahlRichtig: r.richtig, AnzahlGesamt: r.gesamt, Prozent: r.prozent,
    Bestanden: r.bestanden, Antworten: JSON.stringify(antworten), Bemerkung: bemerkung });
  await sp.setzen('KN_Lobby', l.id, { Ergebnis: JSON.stringify(r), Code: e.Title, Fragen: null, Status: 'ausgewertet' });
}

// Die Lehrkraft lässt einen laut App bestandenen Versuch nicht gelten (oder nimmt das zurück). Er zählt weiter, also geht es mit A los.
// Punktzahl und Antworten bleiben unverändert; die Bemerkung hält fest, dass es nicht die App war.
export const ABERKANNT = 'Von der Lehrkraft auf „nicht bestanden“ gesetzt';
export const aberkannt = e => String(e.Bemerkung || '').includes(ABERKANNT);
export async function aberkennen(sp, id, ja = true) {
  const e = await sp.eins('KN_Ergebnisse', id);
  if (!e) throw new Error('Dieses Ergebnis ist nicht mehr da.');
  if (ja ? !e.Bestanden || !e.Abgabe : !aberkannt(e)) return; // schon erledigt, z. B. an einem anderen Gerät
  const rest = String(e.Bemerkung || '').split('; ').filter(x => x && x !== ABERKANNT);
  await sp.setzen('KN_Ergebnisse', id, { Bestanden: !ja, Bemerkung: (ja ? [...rest, ABERKANNT] : rest).join('; ') });
}

// Vor dem Test: nur aus der Lobby. Im laufenden Test: Versuch bleibt sichtbar, zählt aber nicht.
export async function entfernen(sp, id) {
  const l = (await sp.alle('KN_Lobby')).find(x => x.id === id);
  if (!l) return;
  if (l.Status === 'freigegeben' || l.Status === 'abgegeben') {
    const e = await ergebnisZu(sp, l);
    if (e) await sp.setzen('KN_Ergebnisse', e.id, { Abgabe: new Date(sp.jetzt()).toISOString(), Gewertet: false, Bemerkung: 'Von der Lehrkraft abgebrochen' });
  }
  await sp.weg('KN_Lobby', id);
}
