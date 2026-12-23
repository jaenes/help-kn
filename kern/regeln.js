/* Fachliche Regeln der Könnensnachweise. Reine Funktionen, ohne Oberfläche und ohne Speicher. */
export const NIVEAUS = ['A', 'B', 'C'];

/* Welche Niveaus darf jemand in einem Plan als Nächstes machen?
   versuche: abgegebene Versuche dieser Person in diesem Plan. „Nicht gewertet“ zählt nicht. */
export function erlaubteNiveaus(versuche) {
  const v = versuche.filter(x => x.Abgabe && x.Gewertet !== false).sort((a, b) => new Date(a.Abgabe) - new Date(b.Abgabe));
  if (!v.length) return ['A', 'B', 'C'];
  if (v.some(x => x.Niveau === 'C' && x.Bestanden)) return [];
  const letzter = v[v.length - 1];
  return letzter.Bestanden ? [NIVEAUS[NIVEAUS.indexOf(letzter.Niveau) + 1]] : ['A'];
}

export function mischen(liste, zufall = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// „2;5“ → [2, 5] (1-basiert, wie im bisherigen Sheet)
export const richtigListe = s => String(s ?? '').split(';').map(x => parseInt(x, 10)).filter(n => n >= 1 && n <= 5);

/* Zieht je Gruppe höchstens eine Aufgabe, füllt danach auf und mischt die Optionen.
   test: mit Lösungen, bleibt bei der Lehrkraft. fragen: ohne Lösungen, geht ans iPad. */
export function testZiehen(pool, anzahl, zufall = Math.random) {
  if (!(anzahl > 0)) throw new Error('Die Anzahl der Fragen fehlt in KN_Config.');
  const p = mischen(pool.filter(a => a.Aktiv !== false), zufall), gruppen = new Set(), gezogen = [], rest = [];
  for (const a of p) {
    if (gezogen.length < anzahl && !gruppen.has(a.Gruppe || a.Title)) { gruppen.add(a.Gruppe || a.Title); gezogen.push(a); } else rest.push(a);
  }
  gezogen.push(...rest.slice(0, anzahl - gezogen.length));
  if (gezogen.length < anzahl) throw new Error(`Zu wenige aktive Aufgaben: ${gezogen.length} von ${anzahl}.`);
  const test = mischen(gezogen, zufall).map(a => {
    const loesung = richtigListe(a.Richtig);
    const opt = mischen([1, 2, 3, 4, 5].filter(n => String(a['Option' + n] ?? '').trim()), zufall);
    const richtig = opt.flatMap((n, i) => loesung.includes(n) ? [i] : []);
    if (opt.length < 2 || !richtig.length) throw new Error(`Aufgabe ${a.Title} hat keine gültige Lösung.`);
    return { id: a.Title, frage: a.Frage, optionen: opt.map(n => a['Option' + n]), richtig, loesung: a.Loesungsweg || '',
      frageRU: a.FrageRU || '', optionenRU: opt.map(n => a[`Option${n}RU`] || '') };
  });
  return { test, fragen: test.map(({ frage, optionen, frageRU, optionenRU }) => ({ frage, optionen, frageRU, optionenRU })) };
}

// Grenze darf als 0,8 oder als 80 eingetragen sein
export const grenzeAnteil = g => g > 1 ? g / 100 : g;
export function auswerten(test, antworten, grenze) {
  if (!(grenze > 0)) throw new Error('Die Bestehensgrenze fehlt in KN_Config.');
  const richtig = test.filter((f, i) => f.richtig.includes(antworten?.[i])).length;
  return { richtig, gesamt: test.length, prozent: Math.round(richtig / test.length * 100), bestanden: richtig / test.length >= grenzeAnteil(grenze) - 1e-9 };
}

// Ohne leicht verwechselbare Zeichen (0/O, 1/I/L)
export function neuerCode(vergeben = new Set(), zufall = Math.random) {
  const Z = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (;;) {
    const c = Array.from({ length: 6 }, () => Z[Math.floor(zufall() * Z.length)]).join('').replace(/^(...)/, '$1-');
    if (!vergeben.has(c)) return c;
  }
}

const tag = d => { const x = new Date(d); return x.getFullYear() * 1e4 + x.getMonth() * 100 + x.getDate(); };
export const phaseHeute = (phasen, jetzt) => phasen.find(p => tag(p.Von) <= tag(jetzt) && tag(jetzt) <= tag(p.Bis)) || null;
