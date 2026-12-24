/* Bereich „Aufgaben“ im Dashboard: Aufgabenpool pflegen und je Niveau festlegen, was im Test vorkommt.
   Wirkt nur auf Tests, die danach freigegeben werden: Jeder Test trägt seine Fragen selbst bei sich. */
import { NR, TEXTE, neueId, aufgabeSaeubern, aufgabeFehler, poolFehler } from './aufgaben.js';
import { richtigListe, typVon, vorgabeLesen, vorgabeSchreiben, aufbauFehler, testZiehen, grenzeAnteil, ausNiveauA, AUS_A } from './regeln.js';
import { esc, formel } from './ui.js';
import { planStil, motiv } from './bild.js';

const STUFE = { A: 'Basis', B: 'Anwendung', C: 'Transfer' };
const gesetzt = new Map(), satz = t => { if (!gesetzt.has(t)) gesetzt.set(t, formel(t)); return gesetzt.get(t); };
const formelFehler = tex => { try { katex.renderToString(tex, { throwOnError: true, strict: false }); return ''; } catch (e) { return e.message; } };
const nurTyp = (a, b) => typVon(a).localeCompare(typVon(b), 'de', { numeric: true }) || a.Title.localeCompare(b.Title, 'de', { numeric: true });

export function poolBereich(sp, dialog) {
  const s = { ansicht: 'pool', plan: '', niveau: 'A', typ: '', suche: '', aus: false, entwurf: new Map(), fokus: '' };
  const daten = async () => {
    const [config, pool] = await Promise.all([sp.alle('KN_Config'), sp.alle('KN_Aufgaben')]);
    const plaene = [...new Map(config.map(c => [c.Plan, c.Farbe]))]; if (!plaene.some(([p]) => p === s.plan)) s.plan = plaene[0]?.[0] || '';
    return { config, pool, plaene, stil: planStil(plaene.find(([p]) => p === s.plan)?.[1]) };
  };
  const schalter = (feld, werte) => `<div class="reiter" role="group">${werte.map(([w, t]) => `<button data-pool="${feld}" data-wert="${esc(w)}" aria-pressed="${s[feld] === w}">${esc(t)}</button>`).join('')}</div>`;

  /* ---------- Aufgabenpool ---------- */
  let liste = '';
  function gefiltert(pool) {
    const w = s.suche.toLowerCase().split(/\s+/).filter(Boolean);
    return pool.filter(a => a.Plan === s.plan && (s.niveau === 'alle' || a.Niveau === s.niveau) && (!s.typ || typVon(a) === s.typ) && (a.Aktiv === false) === s.aus
      && w.every(x => [a.Title, a.Gruppe, a.Frage, ...NR.map(n => a['Option' + n])].join(' ').toLowerCase().includes(x)));
  }
  function poolSeite({ pool }) {
    const hier = pool.filter(a => a.Plan === s.plan && (s.niveau === 'alle' || a.Niveau === s.niveau)), typen = [...new Set(hier.map(typVon))].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }));
    if (s.typ && !typen.includes(s.typ)) s.typ = '';
    const aus = hier.filter(a => a.Aktiv === false).length;
    return `<div class="filter">${schalter('niveau', [['A', 'A'], ['B', 'B'], ['C', 'C'], ['alle', 'Alle']])}<label>Typ <select data-pool-feld="typ"><option value="">alle Typen</option>${typen.map(t => `<option ${t === s.typ ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><input type="search" data-pool-feld="suche" placeholder="Suchen" aria-label="Aufgaben durchsuchen">${schalter('aus', [[false, `Aktiv ${hier.length - aus}`], [true, `Ausgeblendet ${aus}`]])}<button class="knopf" data-pool="neu">Neue Aufgabe</button></div><div id="poolListe"></div>`;
  }
  function listeHtml(pool) {
    const v = gefiltert(pool).sort((a, b) => a.Niveau.localeCompare(b.Niveau) || nurTyp(a, b));
    if (!v.length) return '<p class="leer">Hier gibt es keine passenden Aufgaben.</p>';
    let kopf = '';
    return v.map(a => {
      const k = `${a.Niveau} ${typVon(a)}`, neu = k !== kopf; kopf = k; const r = richtigListe(a.Richtig);
      return `${neu ? `<h3>${s.niveau === 'alle' ? `<i>${esc(a.Niveau)}</i>` : ''}${esc(typVon(a))}</h3>` : ''}<article class="aufgabe"><div><p>${satz(a.Frage)}</p><p class="leise"><span class="zahl">${esc(a.Title)}</span> Richtig: <b class="ja">${r.map(n => satz(a['Option' + n])).join(' oder ')}</b></p></div><div class="tun"><button class="knopf zwei" data-pool="bearbeiten" data-wert="${esc(a.id)}" aria-label="${esc(a.Title)} bearbeiten">Bearbeiten</button><button class="knopf zwei" data-pool="aktiv" data-wert="${esc(a.id)}" aria-label="${esc(a.Title)} ${a.Aktiv === false ? 'einblenden' : 'ausblenden'}">${a.Aktiv === false ? 'Einblenden' : 'Ausblenden'}</button></div></article>`;
    }).join('');
  }
  async function listeZeigen() {
    const p = document.querySelector('#poolListe'); if (!p) return;
    const h = listeHtml((await daten()).pool); if (p.dataset.da && h === liste) return;
    liste = h; p.dataset.da = 1; p.innerHTML = h;
  }

  /* ---------- Zusammensetzung ---------- */
  function entwurf(c) {
    const e = s.entwurf.get(c.id); if (e) return e;
    return { anzahl: c.AnzahlFragen || 0, vorgabe: vorgabeLesen(c.Zusammensetzung), grenze: grenzeAnteil(c.Bestehensgrenze || 0), stand: c.geaendert };
  }
  const noetig = e => Math.max(1, Math.ceil(e.grenze * e.anzahl - 1e-9));
  const summe = e => [...e.vorgabe.values()].reduce((a, b) => a + b, 0);
  const schritt = (id, was, name, wert, minus, plus, art = '') => `<span class="schritt"><button data-pool="schritt" data-wert="${esc(id)}" data-was="${esc(was)}" data-um="-1" aria-label="${esc(name)}: weniger" ${minus ? '' : 'disabled'}>−</button><output class="${art}">${wert}</output><button data-pool="schritt" data-wert="${esc(id)}" data-was="${esc(was)}" data-um="1" aria-label="${esc(name)}: mehr" ${plus ? '' : 'disabled'}>+</button></span>`;
  function aufbauSeite({ config, pool }) {
    const cs = config.filter(c => c.Plan === s.plan).sort((a, b) => a.Niveau.localeCompare(b.Niveau));
    return `<p class="leise erklaert">Stell bei jedem Aufgabentyp ein, ob er <b>nie</b>, <b>zufällig</b> oder <b>immer</b> vorkommt, und wie oft. Zufällige Typen füllen den Test auf die Gesamtzahl auf.</p><div class="aufbau">${cs.map(c => {
      let e; try { e = entwurf(c); } catch (x) { return `<section class="stufe"><h2>${esc(c.Niveau)}</h2><p class="nein">${esc(x.message)}</p></section>`; }
      const hier = pool.filter(a => a.Plan === c.Plan && a.Niveau === c.Niveau), da = new Map(); for (const a of hier) da.set(typVon(a), (da.get(typVon(a)) || 0) + (a.Aktiv === false ? 0 : 1));
      for (const t of e.vorgabe.keys()) if (t !== AUS_A && !da.has(t)) da.set(t, 0);
      const A = c.Niveau === 'B' ? ausNiveauA(config, pool, c.Plan) : [], vonA = e.vorgabe.get(AUS_A) || 0;
      const alle = summe(e), fest = alle - vonA, frei = [...da].filter(([t, n]) => n && !e.vorgabe.has(t)).length, offen = s.entwurf.has(c.id), fehler = aufbauFehler(hier, e.anzahl, e.vorgabe, A);
      return `<section class="stufe ${offen ? 'offen' : ''}"><div class="stufeKopf"><b>${esc(c.Niveau)}</b><span>${esc(STUFE[c.Niveau] || '')}</span></div>
<div class="feste"><div><span>Aufgaben im Test</span>${schritt(c.id, '#anzahl', 'Aufgaben im Test', e.anzahl, e.anzahl > 1, e.anzahl < 30)}</div><div><span>Bestanden ab</span>${schritt(c.id, '#grenze', 'Bestanden ab', `${noetig(e)} richtig<small>${Math.round(e.grenze * 100)} %</small>`, noetig(e) > 1, noetig(e) < e.anzahl)}</div>${c.Niveau === 'B' ? `<div class="${vonA ? 'immer' : ''}"><span>Rechnungen aus A</span>${schritt(c.id, AUS_A, 'Rechnungen aus A', vonA || 'keine', vonA > 0, vonA < A.length)}</div>` : ''}</div>
<p class="bilanz">${[vonA && `${vonA} aus A`, fest && `${fest} fest`].filter(Boolean).join(', ') || 'Nichts fest'}${e.anzahl > alle ? `, ${e.anzahl - alle} zufällig aus ${frei} ${frei === 1 ? 'Typ' : 'Typen'}` : ''}</p>
<ul>${[...da].sort(([a], [b]) => a.localeCompare(b, 'de', { numeric: true })).map(([t, n]) => { const v = e.vorgabe.get(t); return `<li class="${v === 0 ? 'nie' : v ? 'immer' : ''}"><button class="typ" data-pool="typZeigen" data-wert="${esc(t)}" data-niveau="${esc(c.Niveau)}" aria-label="${esc(t)}: Aufgaben ansehen">${esc(t)}<small>${n} ${n === 1 ? 'Aufgabe' : 'Aufgaben'}</small></button>${schritt(c.id, t, t, v == null ? 'zufällig' : v ? `immer ${v}` : 'nie', v !== 0, (v || 0) < n)}</li>`; }).join('')}</ul>
${fehler ? `<p class="nein" role="alert">${esc(fehler)}</p>` : ''}<div class="tun"><button class="knopf zwei" data-pool="beispiel" data-wert="${esc(c.id)}" ${fehler ? 'disabled' : ''}>Beispieltest</button>${offen ? `<button class="knopf zwei" data-pool="verwerfen" data-wert="${esc(c.id)}">Verwerfen</button><button class="knopf" data-pool="aufbauSpeichern" data-wert="${esc(c.id)}" ${fehler ? 'disabled' : ''}>Speichern</button>` : ''}</div></section>`;
    }).join('')}</div>`;
  }
  function schrittTun(c, was, um) {
    const alt = entwurf(c), e = { ...alt, vorgabe: new Map(alt.vorgabe) };
    if (was === '#anzahl') { e.anzahl = Math.min(30, Math.max(1, e.anzahl + um)); }
    // abgerundet speichern, damit die gewählte Zahl die Grenze sicher erreicht (2 von 3 = 66,66 %)
    else if (was === '#grenze') { e.grenze = Math.floor(Math.min(e.anzahl, Math.max(1, noetig(e) + um)) / e.anzahl * 1e4) / 1e4; e.neueGrenze = true; }
    else if (was === AUS_A) { const n = (e.vorgabe.get(AUS_A) || 0) + um; if (n > 0) e.vorgabe.set(AUS_A, n); else e.vorgabe.delete(AUS_A); e.anzahl = Math.max(e.anzahl, summe(e)); }
    else {
      const v = e.vorgabe.get(was); // nie ← zufällig → immer 1 → immer 2 …
      if (v == null) e.vorgabe.set(was, um < 0 ? 0 : 1); else if (v === 0 && um > 0 || v === 1 && um < 0) e.vorgabe.delete(was); else if (v) e.vorgabe.set(was, v + um);
      e.anzahl = Math.max(e.anzahl, summe(e));
    }
    s.entwurf.set(c.id, e);
  }
  async function aufbauSpeichern(id) {
    const e = s.entwurf.get(id), c = await sp.eins('KN_Config', id); if (!e) return; if (!c) throw new Error('Dieses Niveau gibt es nicht mehr.');
    if (c.geaendert !== e.stand) { s.entwurf.delete(id); throw new Error(`${c.Plan} ${c.Niveau} wurde inzwischen von jemand anderem geändert. Du siehst gleich den neuen Stand, bitte stell es dort noch einmal ein.`); }
    const { config, pool } = await daten(), neu = config.map(x => x.id === id ? { ...x, AnzahlFragen: e.anzahl, Zusammensetzung: vorgabeSchreiben(e.vorgabe) } : x);
    const f = aufbauFehler(pool.filter(a => a.Plan === c.Plan && a.Niveau === c.Niveau), e.anzahl, e.vorgabe, ausNiveauA(config, pool, c.Plan)) || poolFehler(config, pool, pool, neu); if (f) throw new Error(f); // A kann auch B treffen
    await sp.setzen('KN_Config', id, { AnzahlFragen: e.anzahl, Zusammensetzung: vorgabeSchreiben(e.vorgabe), ...(e.neueGrenze ? { Bestehensgrenze: Math.round(e.grenze * 1e4) / 100 } : {}) });
    s.entwurf.delete(id);
  }
  async function beispiel(id) {
    const { config, pool, stil } = await daten(), c = config.find(x => x.id === id), e = entwurf(c), hier = pool.filter(a => a.Plan === c.Plan && a.Niveau === c.Niveau);
    const A = ausNiveauA(config, pool, c.Plan), { test } = testZiehen(hier, e.anzahl, Math.random, e.vorgabe, A), typ = Object.fromEntries([...A.map(a => [a.Title, `aus A: ${typVon(a)}`]), ...hier.map(a => [a.Title, typVon(a)])]);
    ed = null; dialog.style.cssText = stil; dialog.className = '';
    dialog.innerHTML = `<div class="titel"><h2>Beispiel: ${esc(c.Plan)} ${esc(c.Niveau)}</h2><div class="oben"><button class="knopf zwei" data-pool="beispiel" data-wert="${esc(id)}">Neu ziehen</button><button class="knopf zwei" data-pool="zu">Schließen</button></div></div>${test.map((f, i) => `<div class="auf"><div class="fr"><b>${i + 1}</b><span>${satz(f.frage)}</span></div><ul>${f.optionen.map((o, j) => `<li class="${f.richtig.includes(j) ? 'r' : ''}">${satz(o)}</li>`).join('')}</ul><span class="leise">${esc(typ[f.id])}, ${esc(f.id)}</span></div>`).join('')}`;
    if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0;
  }

  /* ---------- Editor ---------- */
  let ed = null, feld = null; // { id, stand, start, sicher, sprache } der offenen Aufgabe; zuletzt benutztes Textfeld
  const lesen = () => {
    const f = dialog.querySelector('form'), w = n => f.elements[n]?.value ?? '';
    return aufgabeSaeubern({ Plan: w('Plan'), Niveau: w('Niveau'), Gruppe: w('Gruppe'), Aktiv: ed.aktiv, ...Object.fromEntries(TEXTE.map(t => [t, w(t)])), Richtig: NR.filter(n => f.elements['r' + n].checked).join(';') });
  };
  const geaendert = () => ed && JSON.stringify(lesen()) !== ed.start;
  async function oeffnen(id, vorlage = null) {
    const { config, pool } = await daten(), a = id ? await sp.eins('KN_Aufgaben', id) : vorlage || { Plan: s.plan, Niveau: s.niveau === 'alle' ? 'A' : s.niveau, Gruppe: s.typ };
    if (!a) throw new Error('Diese Aufgabe gibt es nicht mehr.');
    ed = { id, titel: id ? a.Title : '', stand: a.geaendert, aktiv: id ? a.Aktiv !== false : true, sicher: false, sprache: 'de' }; feld = null;
    const wahl = (n, ws, w) => `<select name="${n}">${ws.map(x => `<option ${x === w ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`, r = richtigListe(a.Richtig);
    const fl = (n, zeilen, label) => `<textarea name="${n}" rows="${zeilen}" aria-label="${esc(label)}" spellcheck="true" ${n.endsWith('RU') ? 'lang="ru"' : ''}>${esc(a[n])}</textarea>`;
    dialog.className = 'weit editor'; dialog.innerHTML = `<form novalidate><div class="titel"><h2>${id ? `Aufgabe ${esc(a.Title)}` : 'Neue Aufgabe'}</h2><div class="oben">${id ? '<button type="button" class="knopf zwei" data-pool="kopie">Als Vorlage nehmen</button>' : ''}<button type="button" class="knopf zwei" data-pool="zu">Schließen</button><button type="submit" class="knopf">Speichern</button></div></div>
<p id="edMeldung" class="nein" role="alert"></p><div class="spalten"><div class="felder">
<div class="dreier"><label>Thema${wahl('Plan', [...new Set(config.map(c => c.Plan))], a.Plan)}</label><label>Niveau${wahl('Niveau', ['A', 'B', 'C'], a.Niveau)}</label><label>Aufgabentyp<input name="Gruppe" list="typen" value="${esc(a.Gruppe)}" autocomplete="off" placeholder="z. B. Kürzen"></label><datalist id="typen"></datalist></div>
<div class="helfer" role="group" aria-label="Formel einfügen"><span class="leise">Formel einfügen:</span>${[['Bruch', '\\frac{§}{}'], ['mal', ' \\cdot §'], ['hoch', '^{§}'], ['Wurzel', '\\sqrt{§}'], ['Komma', '{,}§']].map(([t, x]) => `<button type="button" data-pool="formel" data-wert="${esc(x)}">${t}</button>`).join('')}</div>
<label>Frage${fl('Frage', 4, 'Frage')}</label>
<fieldset><legend>Antworten <span class="leise">Häkchen = richtig</span></legend>${NR.map(n => `<div class="antwort"><input type="checkbox" name="r${n}" aria-label="Antwort ${n} ist richtig" ${r.includes(n) ? 'checked' : ''}>${fl('Option' + n, 1, 'Antwort ' + n)}</div>`).join('')}</fieldset>
<label>Lösungsweg <span class="leise">sieht nur die Lehrkraft</span>${fl('Loesungsweg', 4, 'Lösungsweg')}</label>
<details><summary>Russische Fassung</summary><p class="leise">Leere Felder zeigen auf dem iPad den deutschen Text.</p><label>Frage${fl('FrageRU', 3, 'Frage auf Russisch')}</label>${NR.map(n => `<label>Antwort ${n}${fl(`Option${n}RU`, 1, `Antwort ${n} auf Russisch`)}</label>`).join('')}</details>
</div><div class="vorschau"><div class="titel"><b>So sieht es auf dem iPad aus</b><div class="reiter" role="group" aria-label="Sprache der Vorschau"><button type="button" data-pool="sprache" data-wert="de" aria-pressed="true">DE</button><button type="button" data-pool="sprache" data-wert="ru" aria-pressed="false">RU</button></div></div><div id="edVorschau"></div></div></div></form>`;
    ed.start = JSON.stringify(lesen()); ed.alt = lesen(); ed.pool = pool; ed.config = config; if (vorlage) ed.start = '';
    typenListe(); vorschau(); if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; dialog.querySelector('[name=Frage]').focus();
  }
  function typenListe() {
    const f = dialog.querySelector('form'), v = ed.pool.filter(a => a.Plan === f.elements.Plan.value && a.Niveau === f.elements.Niveau.value);
    dialog.querySelector('#typen').innerHTML = [...new Set(v.map(typVon))].sort().map(t => `<option value="${esc(t)}">`).join('');
    dialog.style.cssText = planStil(ed.config.find(c => c.Plan === f.elements.Plan.value)?.Farbe);
  }
  function vorschau() {
    const a = lesen(), ru = ed.sprache === 'ru', r = richtigListe(a.Richtig), f = aufgabeFehler(a, formelFehler), deutsch = x => JSON.stringify([x.Frage, ...NR.map(n => x['Option' + n])]);
    const ruAlt = ed.alt.FrageRU && a.FrageRU === ed.alt.FrageRU && deutsch(a) !== deutsch(ed.alt);
    dialog.querySelector('#edVorschau').innerHTML = `<p class="frage">${formel(ru && a.FrageRU || a.Frage) || '<span class="leise">Hier erscheint die Frage.</span>'}</p><div class="wahlen">${NR.filter(n => a['Option' + n]).map(n => `<div class="${r.includes(n) ? 'r' : ''}"><i></i><span>${formel(ru && a[`Option${n}RU`] || a['Option' + n])}</span></div>`).join('')}</div><p class="leise">Im Test ist die Reihenfolge gemischt und die richtige Antwort nicht markiert.</p>${a.Loesungsweg ? `<p class="loesung"><b>Lösungsweg</b><br>${formel(a.Loesungsweg)}</p>` : ''}${ruAlt ? '<p class="achtung">Du hast den deutschen Text geändert. Prüfe auch die russische Fassung.</p>' : ''}${f.length && geaendert() ? `<ul class="fehlt"><li>${f.map(esc).join('</li><li>')}</li></ul>` : ''}`;
  }
  function formelEinfuegen(x) {
    const t = feld?.isConnected ? feld : dialog.querySelector('[name=Frage]'), a = t.selectionStart, b = t.selectionEnd, vor = t.value.slice(0, a), mark = t.value.slice(a, b);
    const innen = vor.lastIndexOf('\\(') > vor.lastIndexOf('\\)'), roh = innen ? x : `\\(${x.trimStart()}\\)`, fertig = roh.replace('§', () => mark);
    t.setRangeText(fertig, a, b, 'end'); const pos = a + roh.indexOf('§') + mark.length; t.focus(); t.setSelectionRange(pos, pos); vorschau();
  }
  async function speichern() {
    const m = dialog.querySelector('#edMeldung'), knopf = dialog.querySelector('[type=submit]'), a = lesen(), melde = t => { m.textContent = t; m.scrollIntoView({ block: 'nearest' }); }; if (knopf.disabled) return;
    const f = aufgabeFehler(a, formelFehler); if (f.length) return melde(f.join(' '));
    knopf.disabled = true;
    try {
      const { config, pool } = await daten();
      if (ed.id) {
        const jetzt = await sp.eins('KN_Aufgaben', ed.id); if (!jetzt) throw new Error('Diese Aufgabe gibt es nicht mehr.');
        if (jetzt.geaendert !== ed.stand) throw new Error('Jemand anderes hat diese Aufgabe inzwischen geändert. Kopier dir deinen Text, schließ das Fenster und öffne sie neu.');
        const p = poolFehler(config, pool, pool.map(x => x.id === ed.id ? { ...x, ...a } : x)); if (p) throw new Error(p);
        await sp.setzen('KN_Aufgaben', ed.id, a);
      } else await sp.neu('KN_Aufgaben', { Title: neueId(pool, a.Plan, a.Niveau), ...a });
      // dorthin springen, wo die Aufgabe jetzt steht
      Object.assign(s, { ansicht: 'pool', plan: a.Plan, niveau: s.niveau === 'alle' ? 'alle' : a.Niveau, typ: a.Gruppe, suche: '', aus: !a.Aktiv }); ed = null; dialog.close(); return true;
    } catch (e) { melde(e.message); } finally { knopf.disabled = false; }
  }
  function schliessen() {
    if (geaendert() && !ed.sicher) { ed.sicher = true; const b = dialog.querySelector('[data-pool=zu]'); b.textContent = 'Wirklich verwerfen?'; b.classList.add('gefahr'); return; }
    ed = null; dialog.close();
  }
  dialog.addEventListener('cancel', e => { if (ed) { e.preventDefault(); schliessen(); } });
  dialog.addEventListener('focusin', e => { if (e.target.matches('textarea')) feld = e.target; });
  dialog.addEventListener('input', e => {
    if (!ed) return; if (ed.sicher) { ed.sicher = false; const b = dialog.querySelector('[data-pool=zu]'); b.textContent = 'Schließen'; b.classList.remove('gefahr'); }
    dialog.querySelector('#edMeldung').textContent = ''; if (e.target.tagName === 'SELECT') typenListe(); vorschau();
  });

  return {
    offen: () => s.entwurf.size > 0 || !!geaendert(),
    async seite() {
      const d = await daten();
      return `<div class="themen" role="group" aria-label="Thema">${d.plaene.map(([p, f]) => `<button style="${planStil(f)}" data-pool="plan" data-wert="${esc(p)}" aria-pressed="${p === s.plan}"><span>${motiv(p)}</span>${esc(p)}</button>`).join('')}</div>
<div class="poolbereich" style="${d.stil}">${schalter('ansicht', [['pool', 'Aufgabenpool'], ['aufbau', 'Zusammensetzung']])}${s.ansicht === 'pool' ? poolSeite(d) : aufbauSeite(d)}</div>`;
    },
    async nach() {
      const x = document.querySelector('[data-pool-feld=suche]'); if (x && x !== document.activeElement && x.value !== s.suche) x.value = s.suche;
      await listeZeigen();
      if (s.fokus && document.activeElement === document.body) [...document.querySelectorAll('[data-pool]:not(:disabled)')].find(b => JSON.stringify({ ...b.dataset }) === s.fokus)?.focus({ preventScroll: true });
      s.fokus = '';
    },
    async eingabe(el) { const f = el.dataset.poolFeld; if (!f) return false; s[f] = el.value; if (f === 'suche') { await listeZeigen(); return false; } return true; },
    speichern,
    async klick(b) {
      const { pool: tun, wert } = b.dataset; s.fokus = JSON.stringify({ ...b.dataset });
      if (['ansicht', 'niveau'].includes(tun)) s[tun] = wert; else if (tun === 'aus') s.aus = wert === 'true';
      else if (tun === 'plan') { s.plan = wert; s.typ = ''; }
      else if (tun === 'neu') await oeffnen(null);
      else if (tun === 'bearbeiten') await oeffnen(wert);
      else if (tun === 'kopie') await oeffnen(null, lesen());
      else if (tun === 'zu') schliessen();
      else if (tun === 'formel') formelEinfuegen(wert);
      else if (tun === 'sprache') { ed.sprache = wert; dialog.querySelectorAll('[data-pool=sprache]').forEach(x => x.setAttribute('aria-pressed', x === b)); vorschau(); }
      else if (tun === 'aktiv') {
        const { config, pool } = await daten(), a = pool.find(x => x.id === wert), an = a.Aktiv === false;
        const f = poolFehler(config, pool, pool.map(x => x === a ? { ...x, Aktiv: an } : x)); if (f) throw new Error(f);
        await sp.setzen('KN_Aufgaben', wert, { Aktiv: an });
      }
      else if (tun === 'typZeigen') Object.assign(s, { ansicht: 'pool', niveau: b.dataset.niveau, typ: wert, suche: '', aus: false });
      else if (tun === 'schritt') schrittTun((await daten()).config.find(c => c.id === wert), b.dataset.was, +b.dataset.um);
      else if (tun === 'verwerfen') s.entwurf.delete(wert);
      else if (tun === 'aufbauSpeichern') await aufbauSpeichern(wert);
      else if (tun === 'beispiel') await beispiel(wert);
    },
  };
}
