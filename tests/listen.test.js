import test from 'node:test';
import assert from 'node:assert/strict';
import { LISTEN, SEITE, seiteHolen, pruefen, anlegen, ipadLesetest, spalte, rechteLink } from '../kern/listen.js';
// Nachgebautes SharePoint im Speicher; verteilt Antworten auf Seiten, wie Graph es darf
function attrappe({ gesperrt = [], versteckt = [] } = {}) {
  const listen = [], posts = [];
  const seiten = (v, p) => { const [b, n = 0] = p.split('#'), i = +n; return { value: v.slice(i, i + 4), ...(i + 4 < v.length ? { '@odata.nextLink': `${b}#${i + 4}` } : {}) }; };
  const graph = async (p, json) => {
    if (p.startsWith('/sites/bbsiiklde.sharepoint.com:/sites/HeLP?')) return { id: 'S', webUrl: SEITE };
    if (json) posts.push(p);
    if (json && p === '/sites/S/lists') { const l = { id: 'L' + listen.length, displayName: json.displayName, columns: [{ name: 'Title', text: {} }, ...json.columns] }; listen.push(l); return l; }
    const m = p.match(/^\/sites\/S\/lists\/(L\d+)\/(columns|items)/);
    if (m) {
      const l = listen.find(x => x.id === m[1]);
      if (gesperrt.includes(l.displayName)) throw Object.assign(new Error('x'), { status: 403 });
      if (json) { l.columns.push(json); return json; }
      return m[2] === 'items' ? { value: [] } : seiten(l.columns, p);
    }
    if (p.startsWith('/sites/S/lists?')) return seiten(listen.filter(l => !versteckt.includes(l.displayName)), p);
    throw new Error('Unerwartet: ' + p);
  };
  return { graph, listen, posts };
}
const S = { id: 'S' };
test('legt sechs Listen an, zweiter Lauf ändert nichts', async () => {
  const a = attrappe(); const v = await anlegen(a.graph, await seiteHolen(a.graph));
  assert.equal(v.length, 6); assert.ok(v.every(l => l.id && !l.fehlt.length && !l.falsch.length));
  const n = a.posts.length; await anlegen(a.graph, S); assert.equal(a.posts.length, n);
});
test('Prüfen schreibt nicht', async () => { const a = attrappe(); await pruefen(a.graph, S); assert.equal(a.posts.length, 0); });
test('ergänzt fehlende Spalten und meldet falsche Typen, ohne sie zu ändern', async () => {
  const a = attrappe(); await anlegen(a.graph, S);
  const l = a.listen.find(x => x.displayName === 'KN_Config'); l.columns = l.columns.filter(c => c.name !== 'Farbe');
  const g = l.columns.find(c => c.name === 'AnzahlFragen'); delete g.number; g.text = {};
  const v = (await anlegen(a.graph, S)).find(x => x.name === 'KN_Config');
  assert.deepEqual(v.fehlt, []); assert.deepEqual(v.falsch, ['AnzahlFragen']);
});
test('iPad-Test erkennt richtige und zu weite Rechte', async () => {
  const zu = Object.keys(LISTEN).filter(n => !LISTEN[n].ipad);
  for (const [o, ok] of [[{ gesperrt: zu }, true], [{ versteckt: zu }, true], [{}, false], [{ gesperrt: [...zu, 'KN_Lobby'] }, false]]) {
    const a = attrappe(); await anlegen(a.graph, S); const b = attrappe(o); b.listen.push(...a.listen);
    assert.equal((await ipadLesetest(b.graph, S)).every(t => t.ok), ok);
  }
});
test('Lösungen nur in gesperrten Listen; Spaltennamen gültig', () => {
  for (const [n, d] of Object.entries(LISTEN)) {
    const s = d.spalten.map(x => x[0]); assert.equal(new Set(s).size, s.length);
    s.forEach(x => assert.match(x, /^[A-Za-z][A-Za-z0-9]{0,31}$/)); d.spalten.forEach(spalte);
    if (d.ipad) for (const x of ['Richtig', 'Loesungsweg', 'Test']) assert.ok(!s.includes(x), n + ' ' + x);
  }
  assert.match(rechteLink(SEITE, 'abc'), /user\.aspx\?obj=%7Babc%7D%2Clist&List=%7Babc%7D$/);
});
