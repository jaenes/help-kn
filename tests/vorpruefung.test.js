import test from 'node:test';
import assert from 'node:assert/strict';
import { auftrag, antwortLesen, pdf, formelKasten } from '../kern/vorpruefung.js';
const gut = '{"test":"ABC234","aufgaben":[{"nr":1,"urteil":"plausibel","grund":"3 : 100"},{"nr":3,"urteil":"Unplausibel","grund":"x"}]}';
test('Antwort lesen, auch mit Text und Code-Zeichen darum', () => {
  const r = antwortLesen('Hier:\n```json\n' + gut + '\n```\nGruß', 'ABC234', [1, 3]);
  assert.equal(r.vorschlag[0].urteil, 'plausibel'); assert.equal(r.vorschlag[2].urteil, 'unplausibel'); assert.deepEqual(r.fehlt, []);
  assert.equal(antwortLesen(gut.replace('3 : 100', '\\(3\\cdot 2\\)'), 'ABC234', [1, 3]).vorschlag[0].grund, '\\(3\\cdot 2\\)');
});
test('falsche, fremde und unvollständige Antworten', () => {
  assert.throws(() => antwortLesen('', 'ABC234', [1]), /keine lesbare/); assert.throws(() => antwortLesen('{kaputt}', 'ABC234', [1]), /keine lesbare/);
  assert.throws(() => antwortLesen(gut, 'ZZZ999', [1, 3]), /anderen Test/); assert.throws(() => antwortLesen(gut, 'ABC234', [2]), /keiner Aufgabe/);
  assert.deepEqual(antwortLesen(gut, 'ABC234', [1, 2, 3]).fehlt, [2]);
  const j = x => JSON.stringify({ test: 'ABC234', aufgaben: x });
  assert.throws(() => antwortLesen(j([{ nr: 1, urteil: 'constructor' }]), 'ABC234', [1]), /keiner Aufgabe/);
  assert.deepEqual(antwortLesen(j([{ nr: 1, urteil: 'plausibel' }, { nr: 1, urteil: 'unplausibel' }, { nr: 2, urteil: 'unleserlich' }]), 'ABC234', [1, 2]).fehlt, [1]);
});
test('PDF: Aufbau stimmt, Verweise zeigen auf die Objekte', () => {
  const b = pdf('ABC234', [{ nr: 1, frage: 'Wie viel sind \\(30\\,\\%\\) von 400 €?', antwort: '120 €', loesung: '400 · 0,3 (Klammer) − 1', striche: { h: 700, s: [[10, 10, 50, 80, 90, 20], [5, 5]] } }, { nr: 4, frage: 'ä'.repeat(300), antwort: 'x', loesung: 'y', striche: { s: [[1, 2, 3, 4]] } }]);
  const t = Buffer.from(b).toString('latin1'); assert.match(t, /^%PDF-1\.4/); assert.match(t, /Test ABC234, Aufgabe 1/); assert.ok(!t.includes('NaN') && !t.includes('undefined'));
  const x = +t.match(/startxref\n(\d+)/)[1]; assert.ok(t.startsWith('xref', x));
  [...t.slice(x).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(t.startsWith(`${i + 1} 0 obj`, +m[1])));
  for (const m of t.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.ok(t.startsWith('\nendstream', m.index + m[0].length + +m[1]));
  assert.match(auftrag('ABC234', [1, 4]), /1, 4/);
});
test('Formelsatz: Brüche werden gesetzt, Unbekanntes bleibt als Quelltext stehen', () => {
  const z = t => formelKasten(t, 12).z(0, 0);
  const b = z('\\frac{12}{18} = 0{,}5'); assert.ok(!b.includes('frac') && b.includes(' l S')); assert.match(z('10\\,\\%'), /%/); assert.match(z('90^\\circ'), /\(°\)/);
  assert.match(z('\\unbekannt{3}'), /unbekannt/); assert.match(z('\\frac{1'), /frac/); assert.ok(formelKasten('\\frac{1}{2}', 12).h > formelKasten('1', 12).h);
});
