/* Wählt den Speicher: ?demo = erfundene Daten im Browser, sonst SharePoint nach Anmeldung. */
import { demoSpeicher } from './speicher-demo.js';
import { spSpeicher } from './speicher-sp.js';
import { anmeldung, schluesselLesen } from './graph.js';
import { esc } from './ui.js';
export const DEMO = new URLSearchParams(location.search).has('demo');

export async function speicherOeffnen(ziel, { ipad = false } = {}) {
  if (DEMO) return demoSpeicher();
  let cfg = null; try { cfg = JSON.parse(localStorage.getItem('help-m365') || localStorage.getItem('beta:help-m365') || 'null'); } catch { }
  let a = null, fehler = '';
  for (;;) {
    try {
      if (cfg && !a) a = await anmeldung(cfg);
      if (a?.konto()) { const sp = await spSpeicher(a.graph); sp.konto = a.konto().username; sp.erneuern = () => a.anmelden(); return sp; }
    } catch (e) { fehler = e.message; }
    await new Promise(weiter => {
      const name = a?.konto()?.username;
      ziel.innerHTML = `<div class="anmelden"><img src="icon.png" alt="HeLP"><h1>${ipad ? 'Dieses iPad muss angemeldet werden.' : 'Anmelden'}</h1><p>${ipad ? 'Das macht deine Lehrkraft mit dem Konto für die Prüfungs-iPads.' : 'Melde dich mit deinem Schulkonto an.'}</p>
${cfg ? '' : '<label>Schlüssel der Schule<input id="schluessel" placeholder="HELP-T1-…" autocomplete="off" spellcheck="false"></label>'}
<p class="nein" role="alert">${esc(fehler)}</p><button class="knopf" id="anmelden">${name ? 'Neu anmelden' : 'Mit Microsoft anmelden'}</button></div>`;
      ziel.querySelector('#anmelden').onclick = async ev => {
        ev.target.disabled = true; fehler = '';
        try {
          if (!cfg) { cfg = schluesselLesen(ziel.querySelector('#schluessel').value); localStorage.setItem('help-m365', JSON.stringify(cfg)); }
          a ??= await anmeldung(cfg); await a.anmelden();
        } catch (e) { fehler = e?.errorCode === 'user_cancelled' ? 'Die Anmeldung wurde abgebrochen.' : e.message; }
        weiter();
      };
    });
  }
}
