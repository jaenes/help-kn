/* Anmeldung und Microsoft Graph, wie in HeLP Desk (delegierte Rechte, kein App-Geheimnis).
   Eigener MSAL-Baustein; nur die Rückkehrseite kommt von HeLP Desk, weil genau diese Adresse registriert ist.
   Bisher gibt es sie nur in der Beta; geht HeLP Desk live, hier „beta/“ streichen. */
function pruefzeichen(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36).toUpperCase().padStart(4, '0').slice(-4); }
export function schluesselLesen(text) {
  const m = String(text || '').match(/HELP-T1-([A-Za-z0-9_-]+)-([0-9A-Z]{4})(?![A-Za-z0-9_-])/);
  if (!m || pruefzeichen(m[1]) !== m[2]) throw new Error('Der Schlüssel der Schule ist unvollständig oder falsch.');
  const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  const guid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  if (!guid.test(d.c || '') || !guid.test(d.t || '')) throw new Error('Im Schlüssel fehlen gültige Kennungen.');
  return { schule: String(d.s || 'Schule').slice(0, 120), client: d.c.toLowerCase(), tenant: d.t.toLowerCase(), schluessel: m[0] };
}
export async function anmeldung(cfg) {
  if (!window.msal) throw new Error('Der Anmeldebaustein konnte nicht geladen werden.');
  const pca = new msal.PublicClientApplication({
    auth: { clientId: cfg.client, authority: 'https://login.microsoftonline.com/' + cfg.tenant, redirectUri: new URL('../help-editor/beta/anmelden.html', location.href).href },
    cache: { cacheLocation: 'localStorage' },
  });
  await pca.initialize();
  const konto = pca.getActiveAccount() || pca.getAllAccounts().find(k => k.tenantId === cfg.tenant);
  if (konto) pca.setActiveAccount(konto);
  async function token(scopes) {
    const account = pca.getActiveAccount();
    if (!account) throw new Error('Bitte zuerst anmelden.');
    try { return (await pca.acquireTokenSilent({ scopes, account })).accessToken; }
    catch (e) { if (e instanceof msal.InteractionRequiredAuthError) throw Object.assign(new Error('Die Microsoft-Anmeldung ist abgelaufen.'), { anmelden: true }); throw e; }
  }
  return {
    konto: () => pca.getActiveAccount(),
    async anmelden() { pca.setActiveAccount((await pca.loginPopup({ scopes: ['Sites.ReadWrite.All'], prompt: 'select_account' })).account); },
    async graph(pfad, { method, json, scopes = ['Sites.ReadWrite.All'] } = {}) {
      const t = await token(scopes);
      const r = await fetch(/^https:/.test(pfad) ? pfad : 'https://graph.microsoft.com/v1.0' + pfad, {
        method: method || (json ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + t, ...(json ? { 'Content-Type': 'application/json' } : {}) }, body: json && JSON.stringify(json) });
      if (!r.ok) { let m = r.statusText; try { m = (await r.json()).error?.message || m; } catch { } throw Object.assign(new Error(`Microsoft Graph (${r.status}): ${m}`), { status: r.status, warten: +r.headers.get('Retry-After') || 0 }); }
      return r.status === 204 ? null : r.json();
    },
  };
}
