import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { testZiehen, aufbauFehler, vorgabeLesen, vorgabeSchreiben, grenzeAnteil, auswerten, ausNiveauA, AUS_A } from '../kern/regeln.js';
import { neueId, aufgabeSaeubern, aufgabeFehler, poolFehler } from '../kern/aufgaben.js';
import { demoAufgaben } from '../kern/demo-daten.js';
const katex = createRequire(import.meta.url)('../katex/katex.min.js');
const tex = t => { try { katex.renderToString(t, { throwOnError: true, strict: false }); return ''; } catch (e) { return e.message; } };
const viele = o => Object.entries(o).flatMap(([g, n]) => Array.from({ length: n }, (_, i) => ({ Title: g + i, Plan: 'P', Niveau: 'A', Gruppe: g, Frage: 'F', Option1: 'a', Option2: 'b', Richtig: '1' })));
const zaehl = t => t.test.reduce((z, f) => { const g = f.id.replace(/\d+$/, ''); z[g] = (z[g] || 0) + 1; return z; }, {});

test('Zusammensetzung: fest genau so oft, nie gar nicht, Rest zufällig und verschieden', () => {
  const pool = viele({ w: 4, x: 4, y: 4, z: 4 }), v = new Map([['w', 2], ['x', 0]]);
  for (let i = 0; i < 200; i++) assert.deepEqual(zaehl(testZiehen(pool, 4, Math.random, v)), { w: 2, y: 1, z: 1 });
  for (let i = 0; i < 50; i++) { const z = zaehl(testZiehen(pool, 6, Math.random, v)); assert.equal(z.w, 2); assert.ok(!z.x); assert.equal(z.y + z.z, 4); }
  assert.deepEqual(zaehl(testZiehen(pool, 4)), { w: 1, x: 1, y: 1, z: 1 });
});
test('Zusammensetzung: unmögliche Vorgaben werden erklärt', () => {
  const pool = viele({ x: 2, y: 2 });
  assert.match(aufbauFehler(pool, 5, new Map([['x', 3]])), /„x“: 2 von 3/); assert.match(aufbauFehler(pool, 1, new Map([['x', 2]])), /nur 1/);
  assert.match(aufbauFehler(pool, 3, new Map([['x', 0]])), /2 von 3/); assert.match(aufbauFehler(pool, 1, new Map([['weg', 1]])), /0 von 1/);
  assert.equal(aufbauFehler(pool, 2, new Map([['weg', 0]])), ''); assert.throws(() => testZiehen(pool, 3, Math.random, new Map([['x', 0]])), /2 von 3/);
});
test('Zusammensetzung lesen und schreiben, leer = alles zufällig', () => {
  for (const l of [undefined, null, '', '{}']) assert.equal(vorgabeLesen(l).size, 0);
  assert.equal(vorgabeSchreiben(new Map()), null); assert.throws(() => vorgabeLesen('{x'), /nicht lesbar/);
  const v = new Map([['Kürzen', 2], ['__proto__x', 0]]); assert.deepEqual(new Map([...vorgabeLesen(vorgabeSchreiben(v))].sort()), new Map([...v].sort()));
});
test('Grenze: gewählte Anzahl reicht immer, eine weniger nie', () => {
  for (let n = 1; n <= 30; n++) for (let m = 1; m <= n; m++) {
    const g = Math.round(Math.floor(m / n * 1e4) / 1e4 * 1e4) / 100, t = Array(n).fill({ richtig: [0] }), a = k => auswerten(t, t.map((_, i) => i < k ? 0 : 1), g).bestanden;
    assert.ok(g > 1 && grenzeAnteil(g) <= 1); assert.ok(a(m), `${m}/${n}`); assert.ok(!a(m - 1), `${m - 1}/${n}`);
  }
});
test('Aufgabe säubern und prüfen', () => {
  const gut = aufgabeSaeubern({ Plan: 'Bruchrechnung', Niveau: 'A', Gruppe: ' Kürzen  leicht ', Frage: 'Kürze \\(\\frac{2}{4}\\)', Option1: ' \\(\\frac{1}{2}\\) ', Option3: '2', Richtig: '4;1' });
  assert.equal(gut.Gruppe, 'Kürzen leicht'); assert.equal(gut.Richtig, '1'); assert.equal(gut.Option2, null); assert.deepEqual(aufgabeFehler(gut, tex), []);
  const f = o => aufgabeFehler(aufgabeSaeubern({ ...gut, ...o }), tex).join(' ');
  assert.match(f({ Frage: '' }), /Frage fehlt/); assert.match(f({ Option3: '' }), /zwei Antworten/); assert.match(f({ Richtig: '' }), /als richtig/); assert.match(f({ Richtig: '1;3' }), /falsch sein/);
  assert.match(f({ Option3: '\\( \\frac{1}{2} \\)' }), /doppelt/); assert.match(f({ Frage: '\\(\\frac{1}{2}' }), /nicht abgeschlossen/); assert.match(f({ Option3: '\\(\\frac{1}{\\)' }), /Antwort 3: Die Formel/); assert.match(f({ Gruppe: '' }), /typ fehlt/);
  for (const a of demoAufgaben()) assert.deepEqual(aufgabeFehler(aufgabeSaeubern(a), tex), [], a.Title);
});
test('Kürzel für neue Aufgaben, Schutz vor zu kleinem Pool', () => {
  assert.equal(neueId([], 'Bruchrechnung', 'B'), 'BR-B-N1'); assert.equal(neueId([{ Title: 'BR-B-N9' }, { Title: 'BR-B-N10' }, { Title: 'BR-B-05-2' }], 'Bruchrechnung', 'B'), 'BR-B-N11');
  const pool = viele({ x: 3, y: 1 }), c = [{ Plan: 'P', Niveau: 'A', AnzahlFragen: 3, Zusammensetzung: '{"y":1}' }], ohne = t => pool.map(a => a.Title === t ? { ...a, Aktiv: false } : a);
  assert.equal(poolFehler(c, pool, ohne('x0')), ''); assert.match(poolFehler(c, pool, ohne('y0')), /P A.*„y“/); assert.equal(poolFehler(c, ohne('y0'), ohne('y0')), '');
});
test('B mischt Rechnungen aus A dazu: genau so viele, verschiedene Typen, nie was in A auf „nie“ steht', () => {
  const A = viele({ p: 2, q: 2, r: 2, s: 2 }), B = viele({ t: 3, u: 3, v: 3 }).map(a => ({ ...a, Niveau: 'B' })), pool = [...A, ...B];
  const c = [{ id: 1, Plan: 'P', Niveau: 'A', AnzahlFragen: 3, Zusammensetzung: '{"s":0}' }, { id: 2, Plan: 'P', Niveau: 'B', AnzahlFragen: 6, Zusammensetzung: '{"*A":3}' }];
  const vb = vorgabeLesen(c[1].Zusammensetzung), aus = ausNiveauA(c, pool, 'P'); assert.equal(aus.length, 6);
  for (let i = 0; i < 100; i++) assert.deepEqual(zaehl(testZiehen(B, 6, Math.random, vb, aus)), { p: 1, q: 1, r: 1, t: 1, u: 1, v: 1 });
  assert.match(aufbauFehler(B, 9, new Map([[AUS_A, 7]]), aus), /Niveau A: 6 von 7/);
  // Eine Änderung in A, die B unmöglich macht, wird gemeldet
  const neu = [{ ...c[0], AnzahlFragen: 2, Zusammensetzung: '{"s":0,"r":0,"q":0}' }, c[1]]; assert.match(poolFehler(c, pool, pool, neu), /P B.*Niveau A: 2 von 3/); assert.equal(poolFehler(c, pool, pool, c), '');
  assert.match(poolFehler(c, pool, pool.filter(a => a.Niveau !== 'A' || a.Gruppe === 's' || a.Title === 'p0')), /P (A|B)/);
});
