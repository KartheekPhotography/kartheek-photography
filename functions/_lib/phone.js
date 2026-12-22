/* Phone numbers (Dec 2026). Same rules as the website form (js/quote-pricing.js normalizeMobile) – keep them identical.
   Indian: decided by digit count, so a real number beginning 91… is never changed –
     10 → as typed · 11 starting 0 · 12 starting 91 · 13 starting 091 / +91 0 · 14 starting 0091 → the 10-digit number.
   Other countries: must start with + (or 00) and the country code, e.g. +1 (617) 513-6465 → "+16175136465" (8–15 digits). */
export function cleanPhone(v) {
  const raw = String(v || "").trim(), d = raw.replace(/\D/g, "");
  if (/^(\+|00)/.test(raw)) {
    const intl = raw.startsWith("+") ? d : d.slice(2);
    if (!intl.startsWith("91") && /^[1-9]\d{7,14}$/.test(intl)) return "+" + intl;
  }
  if (d.length === 10) return d;
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 13 && (d.startsWith("091") || d.startsWith("910"))) return d.slice(3);
  if (d.length === 14 && d.startsWith("0091")) return d.slice(4);
  return d;
}
export const isForeign = (v) => /^\+[1-9]\d{7,14}$/.test(cleanPhone(v)) && !cleanPhone(v).startsWith("+91");
export const isIndianMobile = (v) => /^[6-9]\d{9}$/.test(cleanPhone(v));
export const phoneValid = (v) => isIndianMobile(v) || isForeign(v);
