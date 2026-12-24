/* Prüfregeln für einzelne Aufgaben des Pools. Reine Funktionen, ohne Oberfläche und ohne Speicher. */
import { richtigListe, aufbauFehler, vorgabeLesen, ausNiveauA } from './regeln.js';
export const NR = [1, 2, 3, 4, 5];
export const TEXTE = ['Frage', 'Loesungsweg', 'FrageRU', ...NR.map(n => 'Option' + n), ...NR.map(n => `Option${n}RU`)];
const text = w => String(w ?? '').trim();

// Kürzel wie „BR-B-N3“. Das N trennt neue Aufgaben von den übernommenen.
export function neueId(pool, plan, niveau) {
  const vorn = `${plan.slice(0, 2).toUpperCase()}-${niveau}-N`;
  return vorn + (Math.max(0, ...pool.map(a => a.Title.startsWith(vorn) ? parseInt(a.Title.slice(vorn.length), 10) || 0 : 0)) + 1);
}
// Eingaben säubern; leere Felder werden null, damit SharePoint sie leert
export function aufgabeSaeubern(a) {
  const x = { Plan: text(a.Plan), Niveau: text(a.Niveau), Gruppe: text(a.Gruppe).replace(/\s+/g, ' '), Aktiv: a.Aktiv !== false };
  for (const f of TEXTE) x[f] = text(a[f]) || null;
  x.Richtig = [...new Set(richtigListe(a.Richtig))].filter(n => x['Option' + n]).sort().join(';');
  return x;
}
// formelFehler(tex) → Text oder ''. Liefert alle Gründe, warum die Aufgabe so nicht gespeichert werden darf.
export function aufgabeFehler(a, formelFehler = () => '') {
  const f = [], opt = NR.filter(n => a['Option' + n]), loesung = richtigListe(a.Richtig), name = { Frage: 'Frage', Loesungsweg: 'Lösungsweg', FrageRU: 'russische Frage' };
  if (!a.Plan || !['A', 'B', 'C'].includes(a.Niveau)) f.push('Thema oder Niveau fehlt.');
  if (!a.Gruppe) f.push('Der Aufgabentyp fehlt.'); else if (a.Gruppe.length > 100) f.push('Der Aufgabentyp ist zu lang.');
  if (!a.Frage) f.push('Die Frage fehlt.');
  if (opt.length < 2) f.push('Es braucht mindestens zwei Antworten.');
  if (!loesung.length) f.push('Keine Antwort ist als richtig markiert.'); else if (opt.length >= 2 && loesung.length === opt.length) f.push('Mindestens eine Antwort muss falsch sein.');
  const gleich = s => s.replace(/\s+/g, ''), doppelt = opt.filter((n, i) => opt.slice(0, i).some(m => gleich(a['Option' + m]) === gleich(a['Option' + n])));
  if (doppelt.length) f.push(`Antwort ${doppelt.join(' und ')} gibt es doppelt.`);
  for (const k of TEXTE) {
    const t = a[k]; if (!t) continue; const wo = name[k] || `Antwort ${k[6]}${k.endsWith('RU') ? ' (Russisch)' : ''}`;
    if (t.split('\\(').length !== t.split('\\)').length) { f.push(`${wo}: Eine Formel ist nicht abgeschlossen. Jedes \\( braucht ein \\).`); continue; }
    for (const m of t.matchAll(/\\\(([\s\S]*?)\\\)/g)) if (formelFehler(m[1])) { f.push(`${wo}: Die Formel „${m[1]}“ ist nicht lesbar.`); break; }
  }
  return f;
}
// Würde nach dieser Änderung in einem Niveau kein Test mehr zustande kommen? Nur melden, was vorher noch ging.
export function poolFehler(config, vorher, nachher, configNeu = config) {
  const pruef = (cs, c, p) => aufbauFehler(p.filter(a => a.Plan === c.Plan && a.Niveau === c.Niveau), c.AnzahlFragen, vorgabeLesen(c.Zusammensetzung), ausNiveauA(cs, p, c.Plan));
  for (const c of configNeu) {
    if (c.Aktiv === false) continue;
    const f = pruef(configNeu, c, nachher), alt = config.find(x => x.id === c.id && x.Niveau === c.Niveau && x.Plan === c.Plan);
    if (f && !(alt && pruef(config, alt, vorher))) return `Das geht nicht, sonst käme in ${c.Plan} ${c.Niveau} kein Test mehr zustande. ${f}`;
  }
  return '';
}
