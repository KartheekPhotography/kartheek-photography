/* =========================================================
   CRM API CLIENT
   Wrapper around fetch with auth headers and error handling
   ========================================================= */

const BASE = '/api/crm';

function getCsrfHeader() {
  return { 'X-CRM': '1' };
}

async function request(method, path, body) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...getCsrfHeader(),
    },
    credentials: 'include',
  };
  if (body !== undefined) opts.body = JSON.stringify(body);
  /* keepalive: a save started just before the phone switches to WhatsApp (or a call) still reaches the server */
  if (method !== 'GET' && opts.body && opts.body.length < 60000) opts.keepalive = true;

  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}

/* Dec 2026 speed: the same read asked again within a few seconds (dashboard → tap a lead) reuses the answer
   instead of downloading everything again; two screens asking at once share one request.
   Any save (POST / PATCH / PUT / DELETE) clears it, so a change always shows straight away. */
const GET_TTL = 20000, gets = new Map();
function cachedGet(path, maxAge = GET_TTL) {   // maxAge: how old a kept answer may be (a dashboard tap allows 3 minutes)
  const hit = gets.get(path), now = Date.now();
  if (hit && now - hit.t < maxAge) return hit.p;
  const p = request('GET', path);
  gets.set(path, { t: now, p });
  p.catch(() => { if (gets.get(path)?.p === p) gets.delete(path); });   // a failed read is not kept
  return p;
}
const write = (method) => (path, body) => { gets.clear(); return request(method, path, body).finally(() => gets.clear()); };
export const api = {
  get: cachedGet,
  fresh: (path) => { gets.delete(path); return cachedGet(path); },   // skip the reuse
  clearCache: () => gets.clear(),   // Refresh button: everything is read again
  post: write('POST'),
  patch: write('PATCH'),
  put: write('PUT'),
  delete: write('DELETE'),

  // Auth
  auth: {
    me: () => fetch('/api/auth/me', { credentials: 'include' }).then(r => r.json()),
    requestOtp: (email) => fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    }).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.message || `HTTP ${r.status}`);
      return data;
    }),
    verifyOtp: (email, code) => fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, code }),
    }).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.message || `HTTP ${r.status}`);
      return data;
    }),
    logout: () => fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).then(r => r.json()),
  },

  // Helpers
  async downloadPdf(path, filename) {
    const res = await fetch(`${BASE}${path}`, {
      headers: getCsrfHeader(),
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Failed to download PDF');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
};