import test from 'node:test';
import assert from 'node:assert/strict';
import { spSpeicher } from '../kern/speicher-sp.js';
import { verarbeiten, freigeben, aberkennen, aberkannt } from '../kern/ablauf.js';
import { aufgabeSaeubern } from '../kern/aufgaben.js';
import { vorgabeSchreiben } from '../kern/regeln.js';
import { LISTEN } from '../kern/listen.js';
import { demoAufgaben } from '../kern/demo-daten.js';
import { kurzname, lesbar } from '../kern/ui.js';
// Graph-Attrappe: prüft Feldnamen und Typen, lässt leere Felder weg und blättert wie SharePoint
function attrappe({ sichtbar = Object.keys(LISTEN) } = {}) {
  const db = Object.fromEntries(Object.keys(LISTEN).map(n => [n, new Map()])), log = []; let n = 0, drosseln = 0;
  const pruef = (l, f) => { for (const [k, w] of Object.entries(f)) { if (k === 'Title' || w === null) continue; const s = LISTEN[l].spalten.find(x => x[0] === k); assert.ok(s, `${l}.${k} gibt es nicht`);
    const typ = { text: 'string', mehrzeilig: 'string', auswahl: 'string', zeit: 'string', datum: 'string', zahl: 'number', janein: 'boolean' }[s[1]]; assert.equal(typeof w, typ, `${l}.${k}`); if (s[1] === 'auswahl') assert.ok(s[2].werte.includes(w), w); if (s[1] === 'text') assert.ok(w.length <= 255); } };
  const aus = x => ({ id: x.id, createdDateTime: x.c, lastModifiedDateTime: x.m, fields: Object.fromEntries(Object.entries(x.f).filter(([, w]) => w != null)) });
  const fehler = s => { throw Object.assign(new Error('Graph ' + s), { status: s, warten: 1 }); };
  const graph = async (p, { method = 'GET', json } = {}) => {
    log.push(method + ' ' + p); if (drosseln) { drosseln--; fehler(429); }
    if (p.startsWith('/sites/bbs')) return { id: 'S' };
    if (p.startsWith('/sites/S/lists?')) return { value: sichtbar.map(x => ({ id: 'id-' + x, displayName: x })) };
    const [, l, rest] = p.match(/lists\/id-(\w+)\/items(.*)/), jetzt = new Date().toISOString(), id = rest.match(/^\/(\d+)/)?.[1];
    if (method === 'POST') { pruef(l, json.fields); assert.ok(!Object.values(json.fields).includes(null)); const x = { id: String(++n), c: jetzt, m: jetzt, f: { ...json.fields } }; db[l].set(x.id, x); return aus(x); }
    if (id) { const x = db[l].get(id); if (!x) fehler(404); if (method === 'PATCH') { pruef(l, json); Object.assign(x.f, json); x.m = jetzt; return {}; } if (method === 'DELETE') { db[l].delete(id); return null; } return aus(x); }
    const u = new URL('http://x' + rest), ab = +(u.searchParams.get('ab') || 0); let v = [...db[l].values()];
    for (const m of (u.searchParams.get('$filter') || '').matchAll(/fields\/(\w+) eq '((?:[^']|'')*)'/g)) { assert.ok(LISTEN[l].spalten.find(s => s[0] === m[1])[2]?.indexed); v = v.filter(x => x.f[m[1]] === m[2].replace(/''/g, "'")); }
    u.searchParams.set('ab', ab + 40); return { value: v.slice(ab, ab + 40).map(aus), ...(v.length > ab + 40 ? { '@odata.nextLink': `/sites/S/lists/id-${l}/items${u.search}` } : {}) };
  };
  return { graph, db, log, drosseln: k => { drosseln = k; } };
}
const los = async o => { const a = attrappe(o); return { a, sp: await spSpeicher(a.graph, { warte: async () => {} }) }; };
test('ganzer Ablauf über SharePoint-Schnittstelle, Typen passen zu den Listen', async () => {
  const { a, sp } = await los();
  await sp.neu('KN_Config', { Title: 'P A', Plan: 'Prozentrechnung', Niveau: 'A', AnzahlFragen: 8, Bestehensgrenze: 50, Aktiv: true });
  await sp.neu('KN_Phasen', { Title: 'x', Von: new Date(Date.now() - 864e5).toISOString(), Bis: new Date(Date.now() + 864e5).toISOString(), Minuten: 20 });
  for (const x of demoAufgaben().filter(x => x.Plan === 'Prozentrechnung')) await sp.neu('KN_Aufgaben', x);
  const s = await sp.neu('KN_Schueler', { Title: "Mia O'N.", Klasse: "BF1 'c'", Aktiv: true });
  const { id } = await sp.neu('KN_Lobby', { Title: s.Title, SchuelerId: s.id, Klasse: s.Klasse, Plan: 'Prozentrechnung', Status: 'angemeldet' });
  assert.deepEqual(await verarbeiten(sp, s.Klasse), []); assert.equal((await sp.eins('KN_Lobby', id)).ErlaubteNiveaus, 'A');
  await sp.setzen('KN_Lobby', id, { Niveau: 'A', Status: 'bereit' }); await freigeben(sp, id);
  const e = (await sp.alle('KN_Ergebnisse', { LobbyId: id }))[0], t = JSON.parse(e.Test); assert.equal(t.fragen.length, 8);
  await Promise.all([1, 2, 3].map(k => sp.setzen('KN_Lobby', id, { Antworten: JSON.stringify([k]) }))); assert.equal((await sp.eins('KN_Lobby', id)).Antworten, '[3]');
  await sp.setzen('KN_Lobby', id, { Antworten: JSON.stringify(t.fragen.map(f => f.richtig[0])), Status: 'abgegeben' });
  assert.deepEqual(await verarbeiten(sp, s.Klasse), []);
  assert.equal(JSON.parse((await sp.eins('KN_Lobby', id)).Ergebnis).prozent, 100); assert.equal((await sp.alle('KN_Ergebnisse', { SchuelerId: s.id }))[0].Bestanden, true);
  await aberkennen(sp, e.id); const x = await sp.eins('KN_Ergebnisse', e.id); assert.equal(x.Bestanden, false); assert.ok(aberkannt(x)); assert.equal(x.Prozent, 100);
  await sp.weg('KN_Lobby', id); await sp.weg('KN_Lobby', id); assert.equal(await sp.eins('KN_Lobby', id), null);
  assert.ok(a.log.length < 200);
});
test('blättert, merkt sich Listen kurz, wartet bei Drosselung', async () => {
  const { a, sp } = await los(); for (let i = 0; i < 95; i++) await sp.neu('KN_Schueler', { Title: 'S' + i, Klasse: 'K', Aktiv: true });
  assert.equal((await sp.alle('KN_Schueler')).length, 95); const n = a.log.length; await sp.alle('KN_Schueler'); assert.equal(a.log.length, n);
  a.drosseln(2); await sp.neu('KN_Schueler', { Title: 'neu', Klasse: 'K', Aktiv: true }); assert.equal((await sp.alle('KN_Schueler')).length, 96);
});
test('iPad-Konto: ohne Zugriff klare Meldung', async () => {
  const { sp } = await los({ sichtbar: ['KN_Schueler', 'KN_Config', 'KN_Lobby'] });
  assert.equal(sp.sieht('KN_Aufgaben'), false); await assert.rejects(sp.alle('KN_Aufgaben'), /keinen Zugriff/);
});
test('Kurznamen und lesbare Planfarben', () => {
  assert.deepEqual(['Müller, Lena', ' Ali  Kaya ', 'Lena M.', 'Anna-Lena von Berg', 'Cem', 'Kaya, Ali Can'].map(kurzname), ['Lena M.', 'Ali K.', 'Lena M.', 'Anna-Lena B.', 'Cem', 'Ali K.']);
  for (const f of ['#98FAEA', '#A4F76A', '#3274B5']) assert.match(lesbar(f), /^#[0-9a-f]{6}$/); assert.notEqual(lesbar('#98FAEA'), '#98faea');
});
test('Aufgabe und Zusammensetzung über SharePoint: Felder passen, geleerte Felder sind leer, Freigabe hält sich daran', async () => {
  const { sp } = await los();
  const c = await sp.neu('KN_Config', { Title: 'P A', Plan: 'Prozentrechnung', Niveau: 'A', AnzahlFragen: 8, Bestehensgrenze: 50, Aktiv: true });
  await sp.neu('KN_Phasen', { Title: 'x', Von: new Date(Date.now() - 864e5).toISOString(), Bis: new Date(Date.now() + 864e5).toISOString(), Minuten: 20 });
  for (const x of demoAufgaben().filter(x => x.Plan === 'Prozentrechnung')) await sp.neu('KN_Aufgaben', x);
  const neu = aufgabeSaeubern({ Plan: 'Prozentrechnung', Niveau: 'A', Gruppe: 'Eigene', Frage: 'F', Option1: 'a', Option2: 'b', Option3: 'c', Richtig: '2', Loesungsweg: 'x' });
  const { id } = await sp.neu('KN_Aufgaben', { Title: 'PR-A-N1', ...neu });
  await sp.setzen('KN_Aufgaben', id, aufgabeSaeubern({ ...neu, Option3: '', Loesungsweg: '' })); const g = await sp.eins('KN_Aufgaben', id); assert.ok(!g.Option3 && !g.Loesungsweg);
  await sp.setzen('KN_Config', c.id, { AnzahlFragen: 3, Zusammensetzung: vorgabeSchreiben(new Map([['Eigene', 1]])), Bestehensgrenze: 66.66 });
  const s = await sp.neu('KN_Schueler', { Title: 'Mia S.', Klasse: 'K', Aktiv: true }), l = await sp.neu('KN_Lobby', { Title: s.Title, SchuelerId: s.id, Klasse: 'K', Plan: 'Prozentrechnung', Niveau: 'A', Status: 'bereit' });
  await freigeben(sp, l.id); const t = JSON.parse((await sp.alle('KN_Ergebnisse', { LobbyId: l.id }))[0].Test); assert.equal(t.fragen.length, 3); assert.equal(t.fragen.filter(f => f.id === 'PR-A-N1').length, 1);
  await sp.setzen('KN_Config', c.id, { Zusammensetzung: null }); assert.ok(!(await sp.eins('KN_Config', c.id)).Zusammensetzung);
});
