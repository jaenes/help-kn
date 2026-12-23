/* Probebetrieb: gleiche Schnittstelle wie später SharePoint, Daten nur in diesem Browser.
   Ein Schlüssel je Eintrag, damit sich mehrere Fenster nicht überschreiben. */
export function demoSpeicher(ls = globalThis.localStorage, praefix = 'kn-demo:') {
  let n = 0; const horcher = new Set(), melden = () => horcher.forEach(f => f());
  globalThis.addEventListener?.('storage', e => { if (!e.key || e.key.startsWith(praefix)) melden(); });
  const k = (liste, id) => `${praefix}${liste}:${id}`;
  const lies = s => { const t = ls.getItem(s); return t ? JSON.parse(t) : null; };
  const sp = {
    demo: true, takt: { lobby: 3e3, test: 3e3, kurz: 3e3, lehrer: 3e3 }, sieht: () => true,
    async eins(liste, id) { return lies(k(liste, id)); },
    jetzt: () => Date.now(),
    async alle(liste, filter = {}) {
      const v = [];
      for (let i = 0; i < ls.length; i++) { const s = ls.key(i); if (s.startsWith(`${praefix}${liste}:`)) v.push(lies(s)); }
      return v.filter(x => x && Object.entries(filter).every(([f, w]) => x[f] === w)).sort((a, b) => a.id < b.id ? -1 : 1);
    },
    async neu(liste, felder) {
      const id = `${String(Date.now()).padStart(14, '0')}-${String(n++).padStart(5, '0')}-${Math.random().toString(36).slice(2, 7)}`;
      const x = { ...felder, id, geaendert: new Date(sp.jetzt()).toISOString() };
      ls.setItem(k(liste, id), JSON.stringify(x)); melden(); return x;
    },
    async setzen(liste, id, felder) {
      const alt = lies(k(liste, id)); if (!alt) throw Object.assign(new Error('Der Eintrag ist nicht mehr da.'), { status: 404 });
      ls.setItem(k(liste, id), JSON.stringify({ ...alt, ...felder, id, geaendert: new Date(sp.jetzt()).toISOString() })); melden();
    },
    async weg(liste, id) { ls.removeItem(k(liste, id)); melden(); },
    abo(f) { horcher.add(f); return () => horcher.delete(f); },
    leeren() { const w = []; for (let i = 0; i < ls.length; i++) if (ls.key(i).startsWith(praefix)) w.push(ls.key(i)); w.forEach(s => ls.removeItem(s)); melden(); },
  };
  return sp;
}
