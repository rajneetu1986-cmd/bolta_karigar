/* Signed origin tag. The QR holds the facts plus an ECDSA P-256 signature, so any phone can check it without a server.
   DEMO KEY: it is public on purpose so that this prototype runs with no backend. In production the private
   key stays on the server and signs only for artisans whose identity has been checked. */
(function (root) {
  const KEY = { kty: 'EC', crv: 'P-256', x: 'SquqCtpFj8F2-V1Y0UDpB9i49AgguCKgUHzfYxhh0rU', y: '0lblC1evmp51J1sNOcrk7lMVdzVUNabamSEVtB6h1qM' }, DEMO_D = 'Xi2HpEnXEhtsqwg3xK8ejDsTV3blKBNXbxq3hgnNpsA';
  const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const FIELDS = ['id', 'title', 'made', 'days', 'price', 'artisan', 'village', 'home', 'date', 'colours', 'claim', 'phone', 'upi'];
  async function sign(tag) {
    const body = new TextEncoder().encode(JSON.stringify(FIELDS.map(k => tag[k] ?? '')));
    const key = await crypto.subtle.importKey('jwk', { ...KEY, d: DEMO_D }, ALG, false, ['sign']);
    return b64(body) + '.' + b64(await crypto.subtle.sign(SIG, key, body));
  }
  async function verify(token) {
    let tag = null;
    try {
      const [p, s] = token.split('.'), body = un(p), vals = JSON.parse(new TextDecoder().decode(body));
      tag = Object.fromEntries(FIELDS.map((k, i) => [k, vals[i]]));
      const key = await crypto.subtle.importKey('jwk', KEY, ALG, false, ['verify']);
      return { ok: await crypto.subtle.verify(SIG, key, un(s), body), tag };
    } catch (e) { return { ok: false, tag }; }
  }
  /* What a counterfeiter would try: change one field and keep the old signature. */
  function forge(token, changes) {
    const [p, s] = token.split('.'), vals = JSON.parse(new TextDecoder().decode(un(p)));
    Object.entries(changes).forEach(([k, v]) => (vals[FIELDS.indexOf(k)] = v));
    return b64(new TextEncoder().encode(JSON.stringify(vals))) + '.' + s;
  }
  const code = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(6))].map(b => A[b % 32]).join(''); };
  const claimHash = async (c, id) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id + ':' + c.trim().toUpperCase()))).slice(0, 12);
  const api = { sign, verify, forge, code, claimHash }; if (typeof module !== 'undefined') module.exports = api; else root.Tag = api;
})(typeof window !== 'undefined' ? window : globalThis);
