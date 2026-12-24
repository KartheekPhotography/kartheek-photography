import { api, register, setHead, go, act } from "./core.js";
import { $, $$, esc, ic, ftime, confirmBox, toast } from "./ui.js";

const KINDS = [["all", "All"], ["lead", "Leads"], ["couple", "Couples"], ["payment", "Payments"], ["invoice", "Invoices"], ["quotation", "Quotations"], ["version", "Versions"], ["cost", "Costs"], ["screenshot", "Screenshots"]];
const KL = { lead: "Lead", couple: "Couple", client: "Couple", payment: "Payment", invoice: "Invoice", quotation: "Quotation", version: "Version", cost: "Cost", screenshot: "Screenshot" };
let F = "all";

register("bin", async () => {
  setHead("Nothing is lost until you delete it here", "Recycle bin");
  const { items } = await api.get("/bin");
  const cnt = (k) => (k === "all" ? items.length : items.filter((i) => i.kind === k).length);
  return {
    html: `<div class="gl pad">
      <div class="seg" id="bf">${KINDS.map(([k, l]) => `<button class="${F === k ? "on" : ""}" data-k="${k}">${l} <span class="mo">${cnt(k)}</span></button>`).join("")}</div>
      <div class="binbar"><label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" class="bin-all" id="ba"> <span>Select all</span></label><span class="mut" id="bc"></span><span style="flex:1"></span>
        <button class="btn ghost s" id="br" disabled>Restore</button><button class="btn danger s" id="bd" disabled>${ic("trash")} Delete permanently</button></div>
      <div id="bl"></div></div>`,
    after(page) {
      const view = () => items.filter((i) => F === "all" || i.kind === F);
      const sel = () => $$(".binrow input:checked", page).map((c) => c.value);
      const sync = () => { const n = sel().length, v = view().length; $("#bc", page).textContent = n ? `${n} selected` : `${v} item${v === 1 ? "" : "s"}`; $("#br", page).disabled = $("#bd", page).disabled = !n; $("#ba", page).checked = !!v && n === v; };
      const draw = () => {
        const v = view();
        $("#bl", page).innerHTML = v.length ? v.map((i) => `<label class="binrow${i.thumb ? " has-th" : ""}"><input type="checkbox" value="${esc(i.id)}">${i.thumb ? `<img class="bin-th" loading="lazy" src="/api/crm/proof?key=${encodeURIComponent(i.thumb)}" alt="">` : ""}<div class="t"><b>${esc(i.label)}</b><span class="mut">${esc(i.sub || "")}${i.item_count > 1 ? ` · ${i.item_count} records` : ""}</span></div><div style="text-align:right"><span class="mo amb">${KL[i.kind] || esc(i.kind)}</span><div class="mo mut" style="margin-top:4px">${ftime(i.deleted_at)}</div></div></label>`).join("") : `<div class="empty">Recycle bin is empty${F === "all" ? "" : " for this filter"}.</div>`;
        $$(".binrow input", page).forEach((c) => (c.onchange = sync)); sync();
      };
      $$("#bf button", page).forEach((b) => (b.onclick = () => { F = b.dataset.k; $$("#bf button", page).forEach((x) => x.classList.toggle("on", x === b)); draw(); }));
      $("#ba", page).onchange = (e) => { $$(".binrow input", page).forEach((c) => (c.checked = e.target.checked)); sync(); };
      $("#br", page).onclick = async (e) => { const ids = sel(); if (!ids.length) return; const r = await act(e.currentTarget, () => api.post("/bin/restore", { ids }), "Restored"); if (r) go("/bin"); };
      $("#bd", page).onclick = async (e) => {
        const ids = sel(); if (!ids.length) return;
        if (!(await confirmBox({ title: `Delete ${ids.length} item${ids.length === 1 ? "" : "s"} permanently?`, message: "This removes them from the database for good. It cannot be undone.", confirm: "Delete permanently", danger: true, check: "I understand these will be deleted from the database and cannot be recovered." }))) return;
        const r = await act(e.currentTarget, () => api.post("/bin/purge", { ids }), "Deleted permanently"); if (r) go("/bin");
      };
      draw();
    },
  };
});
