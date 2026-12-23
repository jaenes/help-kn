import test from 'node:test';
import assert from 'node:assert/strict';
import { Blatt, pfad, alsSvg, HOEHE } from '../kern/zeichnen.js';
test('Striche: radieren, rückgängig, speichern', () => {
  const b = new Blatt(); b.hinzu([100, 100, 200, 100]); b.hinzu([100, 300, 200, 300]); b.hinzu([500, 500]);
  assert.equal(b.treffer(150, 110).length, 1); assert.equal(b.treffer(150, 200).length, 0); assert.equal(b.treffer(505, 505).length, 1);
  assert.equal(b.trefferLinie(150, 50, 150, 400).length, 2);
  b.leeren(); assert.equal(b.s.length, 0); b.zurueck(); assert.equal(b.s.length, 3); b.zurueck(); assert.equal(b.s.length, 2);
  assert.deepEqual(new Blatt(JSON.parse(JSON.stringify(b.daten()))).s, b.s);
});
test('fremde Daten werden bereinigt', () => {
  assert.equal(alsSvg(null), ''); assert.equal(new Blatt({ h: 1e9, s: 'x' }).s.length, 0); assert.equal(new Blatt({}).h, HOEHE);
  const svg = alsSvg({ s: [[10, 20, '"><script>', 30, 40]] }); assert.ok(!/script/.test(svg)); assert.match(svg, /M10 20L30 40/); assert.match(pfad([5, 6]), /^M5 6l/);
});
