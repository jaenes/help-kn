import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { erlaubteNiveaus, testZiehen, auswerten, richtigListe, phaseHeute, neuerCode } from '../kern/regeln.js';
import { verarbeiten, freigeben, entfernen, aberkennen, aberkannt, KULANZ } from '../kern/ablauf.js';
import { demoSpeicher } from '../kern/speicher-demo.js';
import { demoFuellen, demoAufgaben } from '../kern/demo-daten.js';
const speicherImRam = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
async function start() { const sp = demoSpeicher(speicherImRam()); let t = Date.now(); sp.jetzt = () => t; await demoFuellen(sp); sp.vor = ms => { t += ms; }; return sp; }
const v = (Niveau, Bestanden, tag, rest = {}) => ({ Niveau, Bestanden, Abgabe: `2026-12-${String(tag).padStart(2, '0')}T10:00:00Z`, ...rest });
async function melden(sp, name, plan, niveau) {
  const s = (await sp.alle('KN_Schueler')).find(x => x.Title === name);
  const { id } = await sp.neu('KN_Lobby', { Title: name, SchuelerId: s.id, Klasse: s.Klasse, Plan: plan, Status: 'angemeldet' });
  await verarbeiten(sp, s.Klasse); if (niveau) await sp.setzen('KN_Lobby', id, { Niveau: niveau, Status: 'bereit' }); return id;
}
const lobby = async (sp, id) => (await sp.alle('KN_Lobby')).find(x => x.id === id);
const ergebnis = async (sp, id) => (await sp.alle('KN_Ergebnisse', { LobbyId: id }))[0];

test('Niveau-Regel', () => {
  assert.deepEqual(erlaubteNiveaus([]), ['A', 'B', 'C']);
  for (const n of 'ABC') assert.deepEqual(erlaubteNiveaus([v(n, false, 1)]), ['A']);
  assert.deepEqual(erlaubteNiveaus([v('A', true, 1)]), ['B']);
  assert.deepEqual(erlaubteNiveaus([v('B', true, 1)]), ['C']);
  assert.deepEqual(erlaubteNiveaus([v('B', false, 2), v('A', true, 1)]), ['A']);
  assert.deepEqual(erlaubteNiveaus([v('C', true, 1)]), []);
  assert.deepEqual(erlaubteNiveaus([v('A', true, 1), v('B', false, 2, { Gewertet: false })]), ['B']);
  assert.deepEqual(erlaubteNiveaus([{ Niveau: 'B', Bestanden: false, Abgabe: null }]), ['A', 'B', 'C']);
});
test('Ziehen: eine je Gruppe, dann auffüllen, Lösung wandert mit, iPad bekommt keine', () => {
  const pool = ['x', 'x', 'x', 'y', 'z'].map((g, i) => ({ Title: 'T' + i, Gruppe: g, Frage: 'F', Option1: 'a', Option2: 'richtig1', Option3: 'c', Option5: 'richtig2', Richtig: '2;5' }));
  for (let i = 0; i < 50; i++) {
    const t = testZiehen(pool, 3); assert.equal(new Set(t.test.map(a => pool.find(p => p.Title === a.id).Gruppe)).size, 3);
    t.test.forEach(a => assert.deepEqual(a.richtig.map(j => a.optionen[j]).sort(), ['richtig1', 'richtig2']));
    assert.deepEqual(Object.keys(t.fragen[0]).sort(), ['frage', 'frageRU', 'optionen', 'optionenRU']);
  }
  assert.equal(new Set(testZiehen(pool, 5).test.map(a => a.id)).size, 5);
  assert.throws(() => testZiehen(pool, 6), /Zu wenige/);
});
test('Auswerten, Grenze, Liste, Phase, Code', () => {
  const t = Array.from({ length: 10 }, () => ({ richtig: [1, 2] })), mit = n => t.map((_, i) => i < n ? 2 : 0);
  assert.equal(auswerten(t, mit(8), 80).bestanden, true); assert.equal(auswerten(t, mit(7), 0.8).bestanden, false);
  assert.equal(auswerten(t, [], 50).richtig, 0); assert.deepEqual(richtigListe('2;5'), [2, 5]);
  const p = [{ Von: '2026-12-01T00:00:00', Bis: '2026-12-23T00:00:00', Minuten: 15 }];
  assert.equal(phaseHeute(p, Date.parse('2026-12-23T18:00:00')).Minuten, 15); assert.equal(phaseHeute(p, Date.parse('2026-12-24T01:00:00')), null);
  assert.match(neuerCode(), /^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
});
test('ganzer Ablauf: anmelden, freigeben, abgeben, auswerten, nächstes Niveau', async () => {
  const sp = await start(), id = await melden(sp, 'Ben R.', 'Prozentrechnung', 'A');
  await freigeben(sp, id); let l = await lobby(sp, id);
  assert.equal(l.Status, 'freigegeben'); assert.ok(!/richtig|loesung|DEMO-/i.test(l.Fragen)); assert.equal(Date.parse(l.Ende) - sp.jetzt(), 20 * 6e4);
  const t = JSON.parse((await ergebnis(sp, id)).Test).fragen;
  sp.vor(6e4); await sp.setzen('KN_Lobby', id, { Antworten: JSON.stringify(t.map(a => a.richtig[0])), Status: 'abgegeben' });
  assert.deepEqual(await verarbeiten(sp, 'Demo 1'), []); l = await lobby(sp, id); const e = await ergebnis(sp, id);
  assert.equal(l.Status, 'ausgewertet'); assert.equal(l.Code, e.Title); assert.equal(e.Prozent, 100); assert.equal(e.Bestanden, true);
  const zwei = await melden(sp, 'Ben R.', 'Prozentrechnung'); assert.equal((await lobby(sp, zwei)).ErlaubteNiveaus, 'B');
  await sp.setzen('KN_Ergebnisse', e.id, { Gewertet: false });
  const drei = await melden(sp, 'Ben R.', 'Prozentrechnung'); assert.equal((await lobby(sp, drei)).ErlaubteNiveaus, 'A;B;C');
});
test('gesperrtes Niveau wird bei der Freigabe abgewiesen', async () => {
  const sp = await start(), id = await melden(sp, 'Ali K.', 'Prozentrechnung', 'C');
  await assert.rejects(freigeben(sp, id), /neu wählen/); const l = await lobby(sp, id);
  assert.equal(l.Status, 'niveauwahl'); assert.equal(l.ErlaubteNiveaus, 'A'); assert.equal(await ergebnis(sp, id), undefined);
});
test('doppelt angemeldet, abgebrochen, Zeit abgelaufen, zu spät', async () => {
  const sp = await start(), a = await melden(sp, 'Noah B.', 'Bruchrechnung', 'A'), b = await melden(sp, 'Noah B.', 'Bruchrechnung', 'A');
  await assert.rejects(freigeben(sp, a), /doppelt/); await entfernen(sp, b); await freigeben(sp, a);
  await entfernen(sp, a); assert.equal((await ergebnis(sp, a)).Gewertet, false); assert.equal(await lobby(sp, a), undefined);
  const c = await melden(sp, 'Emma T.', 'Bruchrechnung', 'A'); await freigeben(sp, c); sp.vor(20 * 6e4 + KULANZ + 1);
  await verarbeiten(sp, 'Demo 1'); assert.match((await ergebnis(sp, c)).Bemerkung, /Zeit abgelaufen/);
  const d = await melden(sp, 'Jonas W.', 'Bruchrechnung', 'A'); await freigeben(sp, d); sp.vor(25 * 6e4);
  await sp.setzen('KN_Lobby', d, { Status: 'abgegeben' }); await verarbeiten(sp, 'Demo 1'); assert.match((await ergebnis(sp, d)).Bemerkung, /Nach Ablauf/);
  sp.vor(11 * 6e4); await verarbeiten(sp, 'Demo 1'); assert.equal((await sp.alle('KN_Lobby')).length, 0);
});
test('Demo-Aufgaben: Optionen eindeutig, Formeln setzbar, genug je Niveau', () => {
  const katex = createRequire(import.meta.url)('../katex/katex.min.js'), proNiveau = {};
  for (const a of demoAufgaben()) {
    const o = [1, 2, 3, 4, 5].map(n => a['Option' + n]).filter(Boolean); assert.equal(new Set(o).size, o.length, a.Title + ' ' + o); assert.ok(o.length >= 4, a.Title);
    for (const s of [a.Frage, a.Loesungsweg, a.FrageRU, ...o]) { assert.ok(!/NaN|undefined/.test(s), a.Title); for (const m of s.matchAll(/\\\((.*?)\\\)/g)) katex.renderToString(m[1], { throwOnError: true }); assert.ok(!/\d\.\d/.test(s), a.Title + s); }
    (proNiveau[a.Plan + a.Niveau] ??= new Set()).add(a.Gruppe);
  }
  assert.equal(Object.keys(proNiveau).length, 9, 'jedes Thema hat A, B und C');
  for (const [k, g] of Object.entries(proNiveau)) assert.ok(g.size >= (k.endsWith('A') ? 8 : 6), k);
});
test('Durchgefallen: Rückfall auf A nur in diesem Thema', async () => {
  for (const n of 'ABC') {
    const sp = await start(), id = await melden(sp, 'Ben R.', 'Prozentrechnung', n); assert.equal((await lobby(sp, id)).ErlaubteNiveaus, 'A;B;C');
    await freigeben(sp, id); await sp.setzen('KN_Lobby', id, { Antworten: '[]', Status: 'abgegeben' }); await verarbeiten(sp, 'Demo 1'); await sp.weg('KN_Lobby', id);
    const zwei = await melden(sp, 'Ben R.', 'Prozentrechnung'); assert.equal((await lobby(sp, zwei)).ErlaubteNiveaus, 'A'); await sp.weg('KN_Lobby', zwei);
    const drei = await melden(sp, 'Ben R.', 'Bruchrechnung'); assert.equal((await lobby(sp, drei)).ErlaubteNiveaus, 'A;B;C');
  }
});
test('Rechenweg-Wahl steht am Test, ohne Wahl kommt kein neues Feld dazu', async () => {
  const sp = await start(), a = await melden(sp, 'Ben R.', 'Prozentrechnung', 'A'), b = await melden(sp, 'Emma T.', 'Prozentrechnung', 'A');
  await freigeben(sp, a, { stift: true }); await freigeben(sp, b);
  for (const f of [lobby, ergebnis]) { assert.equal((await f(sp, a)).Stift, true); assert.ok(!('Stift' in await f(sp, b))); }
});
test('Lehrkraft setzt auf nicht bestanden: weiter mit A, zurücknehmbar, Punktzahl bleibt', async () => {
  const sp = await start(), id = await melden(sp, 'Ben R.', 'Prozentrechnung', 'B'); await freigeben(sp, id);
  const t = JSON.parse((await ergebnis(sp, id)).Test).fragen; sp.vor(21 * 6e4);
  await sp.setzen('KN_Lobby', id, { Antworten: JSON.stringify(t.map(a => a.richtig[0])), Status: 'abgegeben' }); await verarbeiten(sp, 'Demo 1'); await sp.weg('KN_Lobby', id);
  const vorher = await ergebnis(sp, id); assert.match(vorher.Bemerkung, /Nach Ablauf/);
  // schon mit C bereit: Die Freigabe prüft neu
  const zwei = await melden(sp, 'Ben R.', 'Prozentrechnung', 'C'); await aberkennen(sp, vorher.id); await aberkennen(sp, vorher.id);
  await assert.rejects(freigeben(sp, zwei), /neu wählen/); assert.equal((await lobby(sp, zwei)).ErlaubteNiveaus, 'A'); await sp.weg('KN_Lobby', zwei);
  const e = await ergebnis(sp, id); assert.ok(aberkannt(e)); assert.equal(e.Prozent, 100); assert.match(e.Bemerkung, /Nach Ablauf.*; Von der Lehrkraft/);
  await aberkennen(sp, vorher.id, false); const z = await ergebnis(sp, id); assert.equal(z.Bestanden, true); assert.equal(z.Bemerkung, vorher.Bemerkung);
  const drei = await melden(sp, 'Ben R.', 'Prozentrechnung'); assert.equal((await lobby(sp, drei)).ErlaubteNiveaus, 'C');
  const ali = (await sp.alle('KN_Ergebnisse')).find(x => x.Title === 'DEM-AAA'); await aberkennen(sp, ali.id, false); assert.equal((await sp.eins('KN_Ergebnisse', ali.id)).Bestanden, false);
});
