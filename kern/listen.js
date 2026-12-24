/* HeLP KN: Aufbau der SharePoint-Listen. Einzige Stelle, an der Namen und Spalten festgelegt sind.
   ipad: was das gemeinsame Konto der Prüfungs-iPads darf ('lesen' | 'mitwirken' | null = kein Zugriff).
   Spalte: [Name, Typ, Zusatz]; „Title“ bringt jede SharePoint-Liste selbst mit. */
export const SEITE = 'https://bbsiiklde.sharepoint.com/sites/HeLP';
const NIVEAUS = ['A', 'B', 'C'], IDX = { indexed: true };
export const STATUS = ['angemeldet', 'niveauwahl', 'bereit', 'freigegeben', 'abgegeben', 'ausgewertet'];

export const LISTEN = {
  KN_Schueler: { ipad: 'lesen', title: 'Anzeigename, z. B. „Lena M.“', spalten: [
    ['Klasse', 'text', IDX], ['Aktiv', 'janein', { an: true }]] },
  KN_Config: { ipad: 'lesen', title: 'Plan und Niveau, z. B. „Prozentrechnung A“', spalten: [
    ['Plan', 'text'], ['Niveau', 'auswahl', { werte: NIVEAUS }], ['AnzahlFragen', 'zahl'],
    ['Bestehensgrenze', 'zahl'], ['Farbe', 'text'], ['Aktiv', 'janein', { an: true }],
    ['Zusammensetzung', 'mehrzeilig']] },
  KN_Lobby: { ipad: 'mitwirken', title: 'Anzeigename', spalten: [
    ['SchuelerId', 'text'], ['Klasse', 'text', IDX], ['Plan', 'text'], ['Niveau', 'auswahl', { werte: NIVEAUS }],
    ['ErlaubteNiveaus', 'text'], ['Status', 'auswahl', { werte: STATUS, indexed: true }],
    ['Fragen', 'mehrzeilig'], ['Antworten', 'mehrzeilig'], ['Ende', 'zeit'], ['Ergebnis', 'mehrzeilig'], ['Code', 'text']] },
  KN_Aufgaben: { ipad: null, title: 'Aufgaben-ID, z. B. „PR-A-11-1“', spalten: [
    ['Plan', 'text', IDX], ['Niveau', 'auswahl', { werte: NIVEAUS }], ['Gruppe', 'text'], ['Frage', 'mehrzeilig'],
    ...[1, 2, 3, 4, 5].map(n => ['Option' + n, 'mehrzeilig']), ['Richtig', 'text'], ['Loesungsweg', 'mehrzeilig'],
    ['Aktiv', 'janein', { an: true }], ['FrageRU', 'mehrzeilig'], ...[1, 2, 3, 4, 5].map(n => [`Option${n}RU`, 'mehrzeilig'])] },
  KN_Ergebnisse: { ipad: null, title: 'Code, z. B. „P3M-QQD“', spalten: [
    ['SchuelerId', 'text', IDX], ['Anzeigename', 'text'], ['Klasse', 'text', IDX], ['Plan', 'text'],
    ['Niveau', 'auswahl', { werte: NIVEAUS }], ['Start', 'zeit'], ['Abgabe', 'zeit'], ['AnzahlRichtig', 'zahl'],
    ['AnzahlGesamt', 'zahl'], ['Prozent', 'zahl'], ['Bestanden', 'janein'], ['Gewertet', 'janein', { an: true }],
    ['Bemerkung', 'mehrzeilig'], ['Test', 'mehrzeilig'], ['Antworten', 'mehrzeilig'], ['LobbyId', 'text', IDX]] },
  KN_Phasen: { ipad: null, title: 'Name der Phase', spalten: [
    ['Von', 'datum'], ['Bis', 'datum'], ['Minuten', 'zahl']] },
};

export function spalte([name, typ, z = {}]) {
  const art = {
    text: { text: {} },
    mehrzeilig: { text: { allowMultipleLines: true, textType: 'plain', linesForEditing: 6 } },
    zahl: { number: {} },
    janein: { boolean: {} },
    auswahl: { choice: { allowTextEntry: false, choices: z.werte, displayAs: 'dropDownMenu' } },
    zeit: { dateTime: { format: 'dateTime', displayAs: 'standard' } },
    datum: { dateTime: { format: 'dateOnly', displayAs: 'standard' } },
  }[typ];
  if (!art) throw new Error('Unbekannter Spaltentyp: ' + typ);
  return { name, ...art, ...(z.indexed ? { indexed: true } : {}), ...(typ === 'janein' ? { defaultValue: { value: z.an ? '1' : '0' } } : {}) };
}
const artVon = s => ['text', 'number', 'boolean', 'choice', 'dateTime'].find(a => s[a]);

export async function alle(graph, pfad) {
  const v = [];
  while (pfad) { const r = await graph(pfad); v.push(...r.value); pfad = r['@odata.nextLink']; }
  return v;
}
export async function seiteHolen(graph, adresse = SEITE) {
  const u = new URL(adresse);
  return graph(`/sites/${u.hostname}:${u.pathname.replace(/\/+$/, '')}?$select=id,displayName,webUrl`);
}

// Nur lesen: Was ist da, was fehlt, was passt nicht?
export async function pruefen(graph, site) {
  const da = await alle(graph, `/sites/${site.id}/lists?$select=id,displayName,webUrl&$top=200`), aus = [];
  for (const [name, def] of Object.entries(LISTEN)) {
    const l = da.find(x => x.displayName === name);
    if (!l) { aus.push({ name, id: null, fehlt: def.spalten.map(s => s[0]), falsch: [] }); continue; }
    const sp = await alle(graph, `/sites/${site.id}/lists/${l.id}/columns`);
    const fehlt = [], falsch = [];
    for (const s of def.spalten) {
      const ist = sp.find(x => x.name === s[0]);
      if (!ist) fehlt.push(s[0]); else if (artVon(ist) !== artVon(spalte(s))) falsch.push(s[0]);
    }
    aus.push({ name, id: l.id, webUrl: l.webUrl, fehlt, falsch });
  }
  return aus;
}

// Legt nur Fehlendes an. Ändert und löscht nie etwas Vorhandenes; darf beliebig oft laufen.
export async function anlegen(graph, site, melden = () => {}) {
  for (const l of await pruefen(graph, site)) {
    const def = LISTEN[l.name];
    if (!l.id) {
      await graph(`/sites/${site.id}/lists`, { displayName: l.name, columns: def.spalten.map(spalte), list: { template: 'genericList' } });
      melden(`${l.name} angelegt`);
    } else for (const n of l.fehlt) {
      await graph(`/sites/${site.id}/lists/${l.id}/columns`, spalte(def.spalten.find(s => s[0] === n)));
      melden(`${l.name}: Spalte ${n} ergänzt`);
    }
  }
  return pruefen(graph, site);
}

// Mit dem iPad-Konto ausführen: Sieht es genau die Listen, die es sehen soll?
export async function ipadLesetest(graph, site) {
  const da = await alle(graph, `/sites/${site.id}/lists?$select=id,displayName&$top=200`), aus = [];
  for (const [name, def] of Object.entries(LISTEN)) {
    const l = da.find(x => x.displayName === name);
    let sieht = false;
    if (l) try { await graph(`/sites/${site.id}/lists/${l.id}/items?$top=1`); sieht = true; }
    catch (e) { if (![401, 403, 404].includes(e.status)) throw e; }
    aus.push({ name, soll: !!def.ipad, sieht, ok: sieht === !!def.ipad });
  }
  return aus;
}
export const rechteLink = (seite, id) => `${seite.replace(/\/+$/, '')}/_layouts/15/user.aspx?obj=${encodeURIComponent(`{${id}},list`)}&List=${encodeURIComponent(`{${id}}`)}`;
