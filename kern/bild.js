/* Bilder und Farben. Leitmotiv ist das Blatt aus dem HeLP-Zeichen: Es steht für eine Person,
   für eine beantwortete Aufgabe und, am Zweig, für die Niveaus A, B und C. */
import { esc, lesbar } from './ui.js';

// Farben eines Themas: --ton = Fläche, --auf = Schrift darauf, --plan = als Schrift auf Weiß lesbar, --hauch = Hintergrund
export function planStil(hex) {
  const h = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#4a4559', c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), hell = .2126 * r + .7152 * g + .0722 * b;
  const zu = a => '#' + c.map(v => Math.round(255 - (255 - v) * a).toString(16).padStart(2, '0')).join('');
  return `--ton:${h};--auf:${hell > .24 ? '#1f1d26' : '#ffffff'};--plan:${lesbar(h)};--hauch:${zu(hell > .5 ? .26 : .13)}`;
}
export const initialen = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w][0].toUpperCase()).join('');
export const person = (name, art = '') => `<span class="person ${art}" aria-hidden="true" data-i="${esc(initialen(name))}"></span>`;

const BLATT = 'M0 0C-14-9-13-27 0-38C13-27 14-9 0 0Z', AST = [[37, 51, -34], [68, 39, 74], [103, 17, 32]];
// Zweig mit einem Blatt je Niveau; mit neu wird das oberste pink wie im HeLP-Zeichen
export function zweig(niveau, neu = false) {
  const n = 'ABC'.indexOf(niveau) + 1;
  return `<svg class="zweig" viewBox="0 -24 142 84" aria-hidden="true"><path d="M8 57C42 54 82 42 104 15" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>${AST.map(([x, y, d], i) => `<g transform="translate(${x} ${y}) rotate(${d})"><path class="${i >= n ? 'leer' : neu && i === n - 1 ? 'neu' : 'voll'}" d="${BLATT}"/></g>`).join('')}</svg>`;
}
const MOTIV = {
  bruch: '<path d="M50 50V8A42 42 0 1 1 13.6 71Z" opacity=".28"/><path d="M44 46V4A42 42 0 0 0 7.6 67Z"/>',
  prozent: Array.from({ length: 25 }, (_, i) => `<rect x="${6 + i % 5 * 18}" y="${6 + Math.floor(i / 5) * 18}" width="14" height="14" rx="3" ${i < 8 ? '' : 'opacity=".28"'}/>`).join(''),
  rechnen: '<path d="M22 6h10v16h16v10H32v16H22V32H6V22h16zM58 22h36v10H58z"/><circle cx="27" cy="77" r="7"/><circle cx="76" cy="66" r="6.5"/><circle cx="76" cy="88" r="6.5"/>',
  blatt: '<path d="M50 4C86 28 88 70 50 96C12 70 14 28 50 4Z"/>',
};
export const motiv = plan => `<svg class="motiv" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${MOTIV[/bruch/i.test(plan) ? 'bruch' : /prozent/i.test(plan) ? 'prozent' : /rechen/i.test(plan) ? 'rechnen' : 'blatt']}</svg>`;
