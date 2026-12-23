/* Schreibfläche für Rechenwege. Gespeichert werden Striche, keine Bilder: klein und in jeder Größe scharf.
   Maß: Das Blatt ist immer 1000 Einheiten breit, Höhe h. Ein Strich ist [x0, y0, x1, y1, …] in ganzen Zahlen. */
export const BREITE = 1000, KARO = 25, HOEHE = 700, MEHR = 350, MAX_HOEHE = 2800;
const klar = s => (Array.isArray(s) ? s : []).map(Number).filter(Number.isFinite);

export class Blatt {
  constructor(d) { this.h = Math.min(MAX_HOEHE, Math.max(HOEHE, Number(d?.h) || HOEHE)); this.s = (Array.isArray(d?.s) ? d.s : []).map(klar).filter(s => s.length >= 2); this.frueher = []; }
  merken() { this.frueher.push([...this.s]); if (this.frueher.length > 60) this.frueher.shift(); }
  hinzu(strich) { this.merken(); this.s.push(strich); }
  // Radierer nimmt ganze Striche weg, die er berührt
  treffer(x, y, r = 16) { return this.s.filter(p => { for (let i = 0; i < p.length; i += 2) { const j = Math.min(i + 2, p.length - 2); if (abstand(x, y, p[i], p[i + 1], p[j], p[j + 1]) <= r) return true; } return false; }); }
  // Zwischen zwei Messpunkten mitprüfen, sonst springt der Radierer bei schnellen Bewegungen über Striche
  trefferLinie(ax, ay, bx, by) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 10)), t = new Set(); for (let i = 0; i <= n; i++) for (const s of this.treffer(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) t.add(s); return [...t]; }
  zurueck() { const v = this.frueher.pop(); if (v) this.s = v; return !!v; }
  leeren() { if (this.s.length) { this.merken(); this.s = []; } }
  daten() { return { h: this.h, s: this.s }; }
}
function abstand(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
// Geglättete Linie durch die Mittelpunkte
export function pfad(p) {
  p = klar(p); if (p.length < 4) return `M${p[0]} ${p[1]}l.1 0`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}
// Fürs Dashboard: nur so hoch wie beschrieben
export function alsSvg(d) {
  const b = new Blatt(d); if (!b.s.length) return '';
  const h = Math.min(b.h, Math.ceil((Math.max(...b.s.flatMap(p => p.filter((_, i) => i % 2))) + 30) / KARO) * KARO);
  return `<svg class="weg" viewBox="0 0 ${BREITE} ${h}" role="img" aria-label="Rechenweg"><path d="${b.s.map(pfad).join('')}" fill="none" stroke="#1d2f6f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

const SYMBOL = { stift: 'M4 20l1-5L16 4l4 4L9 19z', radierer: 'M4 15l9-9 7 7-7 7H8zM9 10l7 7' };
export class Schreibflaeche {
  constructor(geaendert) {
    this.geaendert = geaendert; this.werkzeug = 'stift'; this.blatt = new Blatt(); this.zeiger = null; this.zuletzt = 0;
    try { this.mitStift = localStorage.getItem('kn-stift') === '1'; } catch { }
    const e = this.el = document.createElement('section'); e.className = 'schreiben'; e.setAttribute('aria-label', 'Rechenweg');
    const w = (n, t) => `<button type="button" data-werkzeug="${n}" aria-pressed="${n === 'stift'}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${SYMBOL[n]}"/></svg>${t}</button>`;
    e.innerHTML = `<div class="leiste"><b>Rechenweg</b>${w('stift', 'Stift')}${w('radierer', 'Radierer')}<button type="button" data-blatt="zurueck">Rückgängig</button><button type="button" data-blatt="leeren">Alles löschen</button></div><div class="papier"><canvas></canvas></div><button type="button" class="mehr" data-blatt="mehr">Mehr Platz</button>`;
    this.c = e.querySelector('canvas'); this.x = this.c.getContext('2d');
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); if (this.schreibt) return;
      const { werkzeug, blatt } = b.dataset, l = e.querySelector('[data-blatt=leeren]'), sicher = l.dataset.sicher;
      delete l.dataset.sicher; l.textContent = 'Alles löschen';
      if (werkzeug) { this.werkzeug = werkzeug; e.querySelectorAll('[data-werkzeug]').forEach(k => k.setAttribute('aria-pressed', k === b)); return; }
      if (blatt === 'leeren' && !sicher) { if (this.blatt.s.length) { l.dataset.sicher = 1; l.textContent = 'Wirklich löschen?'; } return; }
      if (blatt === 'zurueck') this.blatt.zurueck(); else if (blatt === 'leeren') this.blatt.leeren(); else this.blatt.h = Math.min(MAX_HOEHE, this.blatt.h + MEHR);
      this.messen(); this.geaendert();
    });
    const c = this.c;
    c.addEventListener('pointerdown', ev => this.an(ev)); c.addEventListener('pointermove', ev => this.zieh(ev));
    c.addEventListener('pointerup', ev => this.ab(ev)); c.addEventListener('pointercancel', ev => this.ab(ev, true));
    // iPad: Mit dem Stift schreiben, mit dem Finger blättern. Ohne Stift schreibt der Finger.
    c.addEventListener('touchstart', ev => { if (!this.mitStift || [...ev.changedTouches].some(t => t.touchType === 'stylus')) ev.preventDefault(); }, { passive: false });
    c.addEventListener('touchmove', ev => { if (this.zeiger != null) ev.preventDefault(); }, { passive: false });
    c.addEventListener('contextmenu', ev => ev.preventDefault());
    new ResizeObserver(() => this.messen()).observe(e.querySelector('.papier')); this.modus();
  }
  get schreibt() { return this.zeiger != null || Date.now() - this.zuletzt < 250; }
  modus() { this.c.style.touchAction = this.mitStift ? 'pan-y' : 'none'; }
  laden(d) { this.abbruch(); this.blatt = new Blatt(d); this.messen(); }
  // Vor der Abgabe: ein gerade begonnener Strich zählt noch mit
  fertig() { if (this.zeiger != null) this.ab({ pointerId: this.zeiger }); }
  abbruch() { this.zeiger = null; this.strich = null; }
  messen() {
    const b = this.el.querySelector('.papier').clientWidth; if (!b) return;
    this.f = b / BREITE; const dpr = Math.min(3, window.devicePixelRatio || 1), h = Math.round(this.blatt.h * this.f);
    this.c.style.height = h + 'px'; this.c.style.backgroundSize = `${KARO * this.f}px ${KARO * this.f}px`;
    this.c.width = Math.round(b * dpr); this.c.height = Math.round(h * dpr); this.x.setTransform(this.f * dpr, 0, 0, this.f * dpr, 0, 0);
    this.el.querySelector('.mehr').hidden = this.blatt.h >= MAX_HOEHE; this.malen();
  }
  malen() {
    const x = this.x; x.clearRect(0, 0, BREITE, this.blatt.h); x.strokeStyle = '#1d2f6f'; x.lineWidth = 3.2; x.lineCap = x.lineJoin = 'round';
    x.stroke(new Path2D([...this.blatt.s, ...(this.strich ? [this.strich] : [])].map(pfad).join('')));
  }
  punkt(ev) { const r = this.c.getBoundingClientRect(); return [Math.round(Math.max(0, Math.min(BREITE, (ev.clientX - r.left) / this.f))), Math.round(Math.max(0, Math.min(this.blatt.h, (ev.clientY - r.top) / this.f)))]; }
  an(ev) {
    if (ev.button > 0) return;
    if (ev.pointerType === 'pen' && !this.mitStift) {
      // Erster Stiftkontakt: ab jetzt zählt der Handballen nicht mehr, ein eben gemalter Ballenabdruck verschwindet
      this.mitStift = true; try { localStorage.setItem('kn-stift', '1'); } catch { } this.modus();
      if (this.zeiger != null) this.abbruch(); else if (this.vomFinger && Date.now() - this.zuletzt < 1000) this.blatt.zurueck();
    }
    if (ev.pointerType === 'touch' && this.mitStift || this.zeiger != null) return;
    ev.preventDefault(); this.zeiger = ev.pointerId; this.vomFinger = ev.pointerType === 'touch'; try { this.c.setPointerCapture(ev.pointerId); } catch { }
    const p = this.punkt(ev); this.radiert = false; this.letzter = null;
    if (this.werkzeug === 'radierer' || ev.buttons & 32) { this.strich = null; this.weg(...p); } else { this.strich = p; this.malen(); }
  }
  weg(x, y) { const [ax, ay] = this.letzter || [x, y]; this.letzter = [x, y]; const t = this.blatt.trefferLinie(ax, ay, x, y); if (!t.length) return; if (!this.radiert) { this.blatt.merken(); this.radiert = true; } this.blatt.s = this.blatt.s.filter(s => !t.includes(s)); this.malen(); }
  zieh(ev) {
    if (ev.pointerId !== this.zeiger) return;
    const alle = ev.getCoalescedEvents?.() || [];
    for (const e of alle.length ? alle : [ev]) {
      const [x, y] = this.punkt(e); if (!this.strich) { this.weg(x, y); continue; }
      const n = this.strich.length; if (Math.hypot(x - this.strich[n - 2], y - this.strich[n - 1]) >= 2) this.strich.push(x, y);
    }
    if (this.strich && !this.bild) this.bild = requestAnimationFrame(() => { this.bild = 0; this.malen(); });
  }
  ab(ev, abgebrochen) {
    if (ev.pointerId !== this.zeiger) return;
    const s = this.strich; this.abbruch(); this.zuletzt = Date.now();
    if (s && !(abgebrochen && this.vomFinger)) this.blatt.hinzu(s);
    this.malen(); if (s || this.radiert) this.geaendert();
  }
}
