/* The event price list for "Add line" and the installment suggestion. It comes from the CRM API (which reads the website's js/quote-config.js),
   because the CRM site does not serve the website's /js/ folder. */
import { api } from "./core.js";
let P;
const load = () => P || (P = api.get("/catalog").catch((e) => { P = null; throw e; }));

export async function catalog() { return (await load()).items; }

/* Is this catalogue event already on the quotation? (matches by key, falling back to the line's name) */
export const taken = (item, lines) => lines.some((l) => (l.key && l.key === item.key) || String(l.name || "").toLowerCase().startsWith(item.base.toLowerCase()));

/* Suggested installment count for a set of lines, using the website's rule (only when a Wedding is on the quotation). */
export async function suggestInstallments(lines) {
  const R = (await load()).installments, has = (k) => lines.some((l) => (l.key === k) || String(l.name || "").toLowerCase().startsWith(k.replace("prewedding", "pre-wedding")));
  return has("wedding") ? R.base + R.extras.filter(has).length : null;
}
