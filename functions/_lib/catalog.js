/* The website's event price list (js/quote-config.js), flattened so the CRM can offer events a client did not pick.
   Read straight from that one file, so changing a price there changes it here. */
import CFG from "../../js/quote-config.js";

export function buildCatalog() {
  const C = CFG, P = C.PRICES, N = C.PDF_NAMES, S = C.SERVICES, items = [];
  let group = "";
  const add = (key, base, name, label, services, amount) => items.push({ group, key, base, name, label, services: [...(services || [])], amount });
  for (const e of C.EVENTS) {
    group = e.label;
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
  return { items, installments: C.INSTALLMENTS };
}
