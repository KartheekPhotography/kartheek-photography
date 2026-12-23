/* Payment screenshots (proof of payment), stored privately in R2.
   Phone-friendly: pick from gallery or camera, shrink to ~300 KB before upload, swipe through them full screen. */
import { api, act } from "./core.js";
import { $, esc, inr, fdate, ftime, ic, toast, overlay, confirmBox } from "./ui.js";

export const proofUrl = (key) => "/api/crm/proof?key=" + encodeURIComponent(key);

/* Shrink to max 1600px on the long side, JPEG ~0.8: a UPI screenshot stays sharp and readable at ~150–350 KB. */
export async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = 1600, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    const data = c.toDataURL("image/jpeg", 0.8);
    return { data, type: "image/jpeg", name: (file.name || "screenshot").replace(/\.[^.]+$/, "") + ".jpg" };
  } finally { URL.revokeObjectURL(url); }
}

export async function uploadProofs(bid, pid, files, onEach) {
  let n = 0;
  for (const f of files) { const s = await shrink(f); await api.post(`/bookings/${bid}/payments/${pid}/proofs`, s); n++; onEach?.(n); }
  return n;
}

/* A file picker block for forms: "Add screenshots" + little previews. Returns { html, files() }. */
export function pickerHtml(id = "pf-in") {
  return `<div class="fld" style="grid-column:1/-1;margin-top:14px"><label>Payment screenshots (optional)</label>
    <label class="btn ghost s pf-pick" for="${id}">${ic("cam")} Add screenshots</label><input id="${id}" type="file" accept="image/*" multiple hidden>
    <div class="pf-prev" data-prev="${id}"></div><p class="mut sm" style="margin-top:6px">UPI / bank screenshots for your records. Only you can see them.</p></div>`;
}
export function wirePicker(root, id = "pf-in") {
  const inp = $("#" + id, root), prev = $(`[data-prev="${id}"]`, root); let files = [];
  const draw = () => { prev.innerHTML = files.map((f, i) => `<span class="pf-th"><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-rm="${i}" aria-label="Remove">${ic("x")}</button></span>`).join(""); };
  inp.onchange = () => { files = files.concat([...inp.files].filter((f) => /^image\//.test(f.type))).slice(0, 10); inp.value = ""; draw(); };
  prev.onclick = (e) => {
    const b = e.target.closest("[data-rm]"); if (b) { files.splice(+b.dataset.rm, 1); draw(); return; }
    const t = e.target.closest(".pf-th"); if (t) previewLocal(files, [...prev.children].indexOf(t), (k) => { files.splice(k, 1); draw(); });   /* tap a thumbnail: see it big, swipe through all */
  };
  return { files: () => files };
}

/* Preview of screenshots picked but not saved yet (Dec 2026): full size, swipe or arrows between them, remove one. */
function previewLocal(files, start, onRemove) {
  let i = start; const urls = files.map((f) => URL.createObjectURL(f));
  const o = overlay({ kicker: "Before saving", title: "Payment screenshots", wide: true,
    body: `<div class="pfv"><div class="pfv-stage"><button class="ib pfv-nav" data-pv="-1" aria-label="Previous">${ic("left")}</button><img id="pfl-img" alt="Payment screenshot"><button class="ib pfv-nav r" data-pv="1" aria-label="Next">${ic("left")}</button></div><div class="row sp pfv-bar"><span class="mut sm">Not saved yet</span><span class="mo" id="pfl-n"></span></div></div>`,
    footer: `<button class="btn danger s" id="pfl-rm" aria-label="Remove this screenshot">${ic("trash")}</button><span style="flex:1"></span>` });
  const show = () => {
    if (!urls.length) { o.close(); return; }
    i = (i + urls.length) % urls.length; $("#pfl-img", o.box).src = urls[i]; $("#pfl-n", o.box).textContent = `${i + 1} / ${urls.length}`;
    o.box.querySelectorAll(".pfv-nav").forEach((b) => (b.hidden = urls.length < 2));
  };
  o.box.addEventListener("click", (e) => { const b = e.target.closest("[data-pv]"); if (b) { i += +b.dataset.pv; show(); } });
  let sx = null; const st = $(".pfv-stage", o.box);
  st.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  st.addEventListener("touchend", (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) { i += dx < 0 ? 1 : -1; show(); } });
  o.box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { i++; show(); } if (e.key === "ArrowLeft") { i--; show(); } });
  $("#pfl-rm", o.box).onclick = () => { onRemove(i); urls.splice(i, 1); show(); };
  show();
  return o;
}

/* Full-screen viewer: swipe / arrows, download, delete, add more. */
export function openViewer({ items, start = 0, title = "Payment screenshots", sub = (x) => "", onChanged, addFor }) {
  let i = start;
  const o = overlay({ kicker: "Proof of payment", title, wide: true,
    body: `<div class="pfv"><div class="pfv-stage"><button class="ib pfv-nav" data-pv="-1" aria-label="Previous">${ic("left")}</button><img id="pfv-img" alt="Payment screenshot"><button class="ib pfv-nav r" data-pv="1" aria-label="Next">${ic("left")}</button></div><div class="row sp pfv-bar"><span class="mut sm" id="pfv-cap"></span><span class="mo" id="pfv-n"></span></div></div>`,
    footer: `<button class="btn danger s" id="pfv-del" aria-label="Delete screenshot">${ic("trash")}</button><span style="flex:1"></span>${addFor ? `<label class="btn ghost" for="pfv-add">${ic("cam")} Add more</label><input id="pfv-add" type="file" accept="image/*" multiple hidden>` : ""}<a class="btn ghost" id="pfv-dl" download>${ic("down")} Download</a>` });
  const show = () => {
    if (!items.length) { o.close(); return; }
    i = (i + items.length) % items.length; const x = items[i];
    $("#pfv-img", o.box).src = proofUrl(x.key); $("#pfv-cap", o.box).textContent = sub(x); $("#pfv-n", o.box).textContent = `${i + 1} / ${items.length}`;
    $("#pfv-dl", o.box).href = proofUrl(x.key); $("#pfv-dl", o.box).setAttribute("download", x.key.split("/").pop());
    o.box.querySelectorAll(".pfv-nav").forEach((b) => (b.hidden = items.length < 2));
  };
  o.box.addEventListener("click", (e) => { const b = e.target.closest("[data-pv]"); if (b) { i += +b.dataset.pv; show(); } });
  let sx = null; const st = $(".pfv-stage", o.box);
  st.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
  st.addEventListener("touchend", (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) { i += dx < 0 ? 1 : -1; show(); } });
  o.box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { i++; show(); } if (e.key === "ArrowLeft") { i--; show(); } });
  $("#pfv-del", o.box).onclick = async (e) => {
    if (!(await confirmBox({ title: "Delete this screenshot?", message: "It moves to the Recycle bin, where you can restore it. The payment and its invoice stay.", confirm: "Move to recycle bin", danger: true }))) return;
    await act(e.currentTarget, async () => { await api.delete("/proof?key=" + encodeURIComponent(items[i].key)); items.splice(i, 1); onChanged?.(); show(); }, "Moved to the Recycle bin");
  };
  const add = $("#pfv-add", o.box);
  if (add) add.onchange = async () => { const fs = [...add.files]; add.value = ""; if (!fs.length) return; toast(`Uploading ${fs.length > 1 ? fs.length + " screenshots" : "screenshot"}…`);
    try { await uploadProofs(addFor.bid, addFor.pid, fs); toast(`${fs.length} screenshot${fs.length > 1 ? "s" : ""} added`); o.close(); onChanged?.(true); } catch (er) { toast(er.message || "Upload failed. Please try again.", true); } };
  show();
  return o;
}

/* Every screenshot for this couple, grouped by payment (and "kept after the payment was deleted"). */
export function openAll(d, onChanged) {
  const byP = {}; for (const x of d.proofs || []) (byP[x.payment_id || "unlinked"] = byP[x.payment_id || "unlinked"] || []).push(x);
  const label = (pid) => { const p = d.payments.find((y) => y.id === pid); return p ? `${inr(p.amount)} · ${fdate(p.received_on)}${p.mode ? " · " + esc(p.mode) : ""}` : "Kept after the payment was deleted"; };
  const groups = Object.keys(byP).sort((a, b) => (a === "unlinked") - (b === "unlinked") || String(d.payments.find((p) => p.id === a)?.received_on || "").localeCompare(String(d.payments.find((p) => p.id === b)?.received_on || "")));
  const o = overlay({ kicker: d.client?.name || "Couple", title: "All payment screenshots", wide: true,
    body: groups.length ? groups.map((g) => `<div class="pf-grp"><div class="row sp"><b>${label(g)}</b><span class="mo">${byP[g].length}</span></div><div class="pf-grid">${byP[g].map((x, i) => `<button type="button" class="pf-cell" data-g="${g}" data-i="${i}"><img loading="lazy" src="${proofUrl(x.key)}" alt=""><span>${ftime(x.uploaded)}</span></button>`).join("")}</div></div>`).join("") : `<p class="mut">No screenshots yet. Add them from each payment.</p>` });
  o.box.addEventListener("click", (e) => { const c = e.target.closest("[data-g]"); if (!c) return; const g = c.dataset.g;
    openViewer({ items: byP[g], start: +c.dataset.i, sub: () => label(g), onChanged: (reload) => { o.close(); onChanged?.(reload); }, addFor: g !== "unlinked" ? { bid: d.booking.id, pid: g } : null }); });
  return o;
}
