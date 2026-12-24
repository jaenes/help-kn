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

/* Zusammensetzung eines Niveaus (KN_Config.Zusammensetzung): JSON { Typ: Anzahl }. Typ = Spalte „Gruppe“ der Aufgabe.
   0 = kommt nie vor, 1 und mehr = kommt immer genau so oft vor, nicht genannt = darf zufällig vorkommen. */
export const typVon = a => a.Gruppe || a.Title;
export function vorgabeLesen(s) {
  let v; try { v = JSON.parse(s || '{}'); } catch { throw new Error('Die Zusammensetzung in KN_Config ist nicht lesbar.'); }
  return new Map(Object.entries(v || {}).filter(([, n]) => Number.isInteger(n) && n >= 0));
}
export const vorgabeSchreiben = v => v.size ? JSON.stringify(Object.fromEntries([...v].sort(([a], [b]) => a.localeCompare(b, 'de')))) : null;
// Lässt sich aus diesen Aufgaben (ein Plan, ein Niveau) so ein Test ziehen? Leerer Text = ja
export function aufbauFehler(pool, anzahl, vorgabe = new Map()) {
  if (!(anzahl > 0)) return 'Die Anzahl der Fragen fehlt.';
  const p = pool.filter(a => a.Aktiv !== false); let fest = 0;
  for (const [typ, n] of vorgabe) { fest += n; const da = p.filter(a => typVon(a) === typ).length; if (da < n) return `Zu wenige aktive Aufgaben bei „${typ}“: ${da} von ${n}.`; }
  if (fest > anzahl) return `Fest eingeplant sind ${fest} Aufgaben, der Test hat aber nur ${anzahl}.`;
  const frei = p.filter(a => !vorgabe.has(typVon(a))).length;
  return frei < anzahl - fest ? `Zu wenige aktive Aufgaben: ${fest + frei} von ${anzahl}.` : '';
}

/* Zieht zuerst die festen Typen, dann je zufälligem Typ höchstens eine Aufgabe, füllt danach auf und mischt die Optionen.
   test: mit Lösungen, bleibt bei der Lehrkraft. fragen: ohne Lösungen, geht ans iPad. */
export function testZiehen(pool, anzahl, zufall = Math.random, vorgabe = new Map()) {
  if (!(anzahl > 0)) throw new Error('Die Anzahl der Fragen fehlt in KN_Config.');
  const f = aufbauFehler(pool, anzahl, vorgabe); if (f) throw new Error(f);
  const p = mischen(pool.filter(a => a.Aktiv !== false), zufall), typen = new Set(), rest = [];
  const gezogen = [...vorgabe].flatMap(([typ, n]) => p.filter(a => typVon(a) === typ).slice(0, n));
  for (const a of p) {
    const typ = typVon(a); if (vorgabe.has(typ)) continue;
    if (gezogen.length < anzahl && !typen.has(typ)) { typen.add(typ); gezogen.push(a); } else rest.push(a);
  }
  gezogen.push(...rest.slice(0, anzahl - gezogen.length));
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
