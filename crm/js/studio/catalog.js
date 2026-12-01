/* The website's event price list (js/quote-config.js), flattened so the CRM can offer events that a client did not pick.
   Prices, names and descriptions are read from that one file, so changing it there changes it here too. */
let cfgP;
const loadCfg = () => cfgP || (cfgP = new Promise((res, rej) => {
  if (window.QUOTE_CONFIG) return res(window.QUOTE_CONFIG);
  const s = document.createElement("script"); s.src = "/js/quote-config.js";
  s.onload = () => (window.QUOTE_CONFIG ? res(window.QUOTE_CONFIG) : rej(new Error("no config"))); s.onerror = () => { cfgP = null; rej(new Error("Couldn't load the price list")); };
  document.head.appendChild(s);
}));

export async function catalog() {
  const C = await loadCfg(), P = C.PRICES, N = C.PDF_NAMES, S = C.SERVICES, out = [];
  const add = (key, base, name, label, services, amount) => out.push({ key, base, name, label, services: [...(services || [])], amount });
  for (const e of C.EVENTS) {
    if (e.kind === "choice" && e.key !== "albums") for (const o of e.options) add(e.key, N[e.key][o.value].split(" - ")[0], N[e.key][o.value], o.label, S[e.key][o.value], P[e.key][o.value]);
    else if (e.key === "albums") for (const o of e.options) add("albums", "Albums", N.albums, o.label, S.albums[o.value], P.albums[o.value]);
    else if (e.kind === "fixed") add(e.key, N[e.key], N[e.key], e.fixed, S[e.key], Object.values(P[e.key])[0]);
    else if (e.kind === "haldi") for (const o of e.options) { const k = "haldi_" + o.id; add(k, N[k], N[k], o.label, S[k], Object.values(P[k])[0]); }
    else if (e.key === "prewedding") {
      add("prewedding", "Pre-Wedding", N.prewedding, "Photos", S.prewedding.photos, P.prewedding.photos);
      add("prewedding", "Pre-Wedding", N.prewedding, "Cinematic Video", S.prewedding.video, P.prewedding.video);
      add("prewedding", "Pre-Wedding", N.prewedding, "Photos + Cinematic Video", [...S.prewedding.photos, ...S.prewedding.video], P.prewedding.both);
    }
  }
  return out;
}

/* Is this catalogue event already on the quotation? (matches by key, falling back to the line's name) */
export const taken = (item, lines) => lines.some((l) => (l.key && l.key === item.key) || String(l.name || "").toLowerCase().startsWith(item.base.toLowerCase()));

/* Suggested installment count for a set of lines, using the website's rule (only when a Wedding is on the quotation). */
export async function suggestInstallments(lines) {
  const R = (await loadCfg()).INSTALLMENTS, has = (k) => lines.some((l) => (l.key === k) || String(l.name || "").toLowerCase().startsWith(k.replace("prewedding", "pre-wedding")));
  return has("wedding") ? R.base + R.extras.filter(has).length : null;
}
