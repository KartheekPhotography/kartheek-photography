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

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path, body) => request('DELETE', path, body),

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