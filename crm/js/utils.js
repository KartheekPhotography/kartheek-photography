/* =========================================================
   CRM UTILITIES
   ========================================================= */

// Indian digit grouping: 255000 -> 2,55,000
export function formatINR(n) {
  const s = String(Math.abs(Math.round(n || 0)));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (n < 0 ? '-' : '') + (rest ? rest + ',' : '') + last3;
}

// Format date as "09 Jun, 2024"
export function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr.replace(/-/g, '/'));
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleString('en-IN', { month: 'short' });
    const year = d.getFullYear();
    return `${day} ${month}, ${year}`;
  } catch {
    return dateStr;
  }
}

// Format date for input (YYYY-MM-DD)
export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr.replace(/-/g, '/'));
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

// Escape HTML
export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&',
    '<': '<',
    '>': '>',
    '"': '"',
    "'": "'",
  })[char]);
}

// Debounce
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// Generate UUID
export function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() :
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
}

// Format timestamp for display
export function formatTimestamp(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts.replace(/-/g, '/'));
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  } catch {
    return ts;
  }
}

// Parse query string
export function parseQuery(search) {
  const params = new URLSearchParams(search);
  const obj = {};
  for (const [k, v] of params) obj[k] = v;
  return obj;
}

// Build query string
export function buildQuery(obj) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, v);
  }
  return params.toString();
}

// Deep clone
export function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Class name helper
export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}