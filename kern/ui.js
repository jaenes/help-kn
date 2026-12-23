export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Text mit Formeln in \( … \); alles andere wird als reiner Text ausgegeben
export const formel = t => String(t ?? '').split(/(\\\([\s\S]*?\\\))/).map(s => s.startsWith('\\(') && s.endsWith('\\)')
  ? katex.renderToString(s.slice(2, -2), { throwOnError: false, strict: false }) : esc(s).replace(/\n/g, '<br>')).join('');
export const uhr = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Planfarbe so weit abdunkeln, dass sie als Schrift auf Weiß lesbar ist (Kontrast 4,5)
export function lesbar(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#4a4559';
  let c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const hell = () => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  while (1.05 / (hell() + .05) < 4.6) c = c.map(v => v * .94);
  return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
// „Müller, Lena“ oder „Lena Müller“ → „Lena M.“
export function kurzname(t) {
  t = t.trim().replace(/\s+/g, ' '); if (!t) return '';
  if (/^\S.* \S\.$/.test(t)) return t;
  const k = t.split(',').map(x => x.trim());
  if (k.length === 2 && k[1]) return `${k[1].split(' ')[0]} ${k[0][0].toUpperCase()}.`;
  const w = t.split(' '); return w.length < 2 ? t : `${w[0]} ${w[w.length - 1][0].toUpperCase()}.`;
}
