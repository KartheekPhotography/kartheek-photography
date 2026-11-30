import { api, register, setHead, go, act, errMsg } from "./core.js";
import { $, $$, esc, fdate, fshort, rel, daysTo, ymd, ic, pill, chip, toast, confirmBox } from "./ui.js";
import { formModal } from "./v-book.js";

let DF = "open"; const OPEN = new Set();
const done = (x) => x.status === "delivered";
register("deliverables", async () => {
  setHead("Customer-wise delivery tracker", "Deliverables");
  const { bookings } = await api.get("/deliverables");
  const rows = bookings.filter((b) => b.deliverables.length || b.events.length);
  const all = rows.flatMap((b) => b.deliverables), dn = all.filter(done).length;
  const list = () => rows.filter((b) => DF === "all" ? true : DF === "done" ? b.deliverables.length && b.deliverables.every(done) : b.deliverables.some((x) => !done(x)) || !b.deliverables.length);
  const card = (b) => {
    const tot = b.deliverables.length, d = b.deliverables.filter(done).length, pct = tot ? Math.round(d / tot * 100) : 0, today = ymd();
    const evs = b.events.filter((e) => e.event_date), next = evs.find((e) => e.event_date >= today) || evs[evs.length - 1], open = OPEN.has(b.id);
    const groups = [...b.events.map((e) => ({ ev: e, items: b.deliverables.filter((x) => x.event_id === e.id) })), { ev: null, items: b.deliverables.filter((x) => !x.event_id || !b.events.some((e) => e.id === x.event_id)) }].filter((g) => g.ev || g.items.length);
    return `<div class="gl dvc ${open ? "open" : ""}" data-b="${b.id}"><button class="dvh" data-tog="${b.id}" aria-expanded="${open}"><div class="t"><b class="nm2">${esc(b.client_name)}${b.partner_name ? ` & ${esc(b.partner_name)}` : ""}</b><span class="mut sm">${next ? `${ic("cal")} ${esc(next.title)} · ${fdate(next.event_date)} · <span class="cd">${rel(next.event_date)}</span>` : "No event date yet"}</span></div><div class="dvp"><span class="mo">${d}/${tot} done</span><div class="pbar"><i data-w="${pct}"></i></div></div><span class="chev">${ic("chev")}</span></button>
      <div class="dvb" ${open ? "" : "hidden"}>${groups.map((g) => `<div class="dvg"><div class="row sp"><div><b>${esc(g.ev ? g.ev.title : "General")}</b>${g.ev ? `<span class="mut sm"> · ${fdate(g.ev.event_date)}${g.ev.venue || g.ev.city ? " · " + esc([g.ev.venue, g.ev.city].filter(Boolean).join(", ")) : ""}</span>` : ""}</div><button class="btn ghost xs" data-add="${b.id}" data-ev="${g.ev ? g.ev.id : ""}">${ic("plus")} Add</button></div>
        ${g.items.length ? g.items.map((x) => `<div class="dvi ${done(x) ? "ok" : ""}"><button class="ck ${done(x) ? "on" : ""}" data-chk="${x.id}" data-b="${b.id}" aria-label="${done(x) ? "Reopen" : "Mark complete"}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button><div class="t"><b>${esc(x.title)}</b><span class="mut sm">${done(x) ? `Delivered ${fdate(x.delivered_on)}` : x.due_date ? `Due ${fdate(x.due_date)}${daysTo(x.due_date) < 0 ? " · overdue" : ""}` : "No due date"}${x.assignee ? " · " + esc(x.assignee) : ""}${x.link_url ? ` · <a class="amb" target="_blank" rel="noopener" href="${esc(x.link_url)}">link</a>` : ""}</span>${x.notes ? `<span class="mut sm">${esc(x.notes)}</span>` : ""}</div>${pill(x.status)}<button class="ib sm-ib" data-edit="${x.id}" data-b="${b.id}" aria-label="Edit">${ic("edit")}</button><button class="ib sm-ib" data-rm="${x.id}" data-b="${b.id}" aria-label="Delete">${ic("trash")}</button></div>`).join("") : `<p class="mut sm" style="padding:6px 2px">No deliverables for this event yet.</p>`}</div>`).join("")}<a class="btn ghost xs" href="#/bookings/${b.id}" style="margin-top:10px">Open booking</a></div></div>`;
  };
  return { html: `<div class="stats st"><div class="gl stat"><span class="mo">Couples</span><b>${rows.length}</b></div><div class="gl stat"><span class="mo">Deliverables</span><b>${all.length}</b></div><div class="gl stat"><span class="mo">Delivered</span><b>${dn}</b></div><div class="gl stat"><span class="mo">Pending</span><b class="amb">${all.length - dn}</b></div></div>
  <div class="chips scroll" id="df" style="margin-bottom:16px">${[["open", "Pending"], ["done", "Completed"], ["all", "All"]].map(([k, l]) => chip(l, DF === k, `data-f="${k}"`)).join("")}</div><div class="stack" id="dl"></div>`,
    after(page) {
      const draw = () => { $("#dl", page).innerHTML = list().length ? list().map(card).join("") : `<div class="gl empty"><h3>Nothing here</h3>Book a couple to start tracking their deliverables.</div>`; $$("#df .chip", page).forEach((c) => c.classList.toggle("on", c.dataset.f === DF)); requestAnimationFrame(() => $$("[data-w]", page).forEach((e) => (e.style.width = e.dataset.w + "%"))); };
      draw(); const reload = () => window.dispatchEvent(new HashChangeEvent("hashchange"));
      const find = (bid, id) => rows.find((b) => b.id === bid)?.deliverables.find((x) => x.id === id);
      const evOpts = (b) => [["", "General (whole booking)"], ...b.events.map((e) => [e.id, e.title + (e.event_date ? " · " + fshort(e.event_date) : "")])];
      const FIELDS = (b) => [{ name: "title", label: "Deliverable", required: true, full: true }, { name: "kind", label: "Type", type: "select", options: ["album", "photos", "video", "reel", "teaser", "other"] }, { name: "event_id", label: "For event", type: "select", options: evOpts(b) }, { name: "status", label: "Status", type: "select", options: ["pending", "in_progress", "ready", "delivered"] }, { name: "due_date", label: "Due date", type: "date" }, { name: "delivered_on", label: "Delivered on", type: "date" }, { name: "assignee", label: "Assigned to" }, { name: "link_url", label: "Link (https://…)", full: true }, { name: "notes", label: "Notes", full: true }];
      $("#df", page).onclick = (e) => { const c = e.target.closest("[data-f]"); if (c) { DF = c.dataset.f; draw(); } };
      $("#dl", page).onclick = async (e) => {
        const q = (s) => e.target.closest(s);
        if (q("[data-tog]")) { const id = q("[data-tog]").dataset.tog; OPEN.has(id) ? OPEN.delete(id) : OPEN.add(id); const c = q(".dvc"); c.classList.toggle("open"); $(".dvb", c).hidden = !OPEN.has(id); q("[data-tog]").setAttribute("aria-expanded", OPEN.has(id)); return; }
        const b = rows.find((x) => x.id === (q("[data-add]")?.dataset.add || q("[data-b]")?.dataset.b)); if (!b) return;
        if (q("[data-add]")) return formModal({ title: "Add deliverable", kicker: b.client_name, fields: FIELDS(b), values: { status: "pending", kind: "album", event_id: q("[data-add]").dataset.ev }, onSubmit: async (v) => { await api.post(`/bookings/${b.id}/deliverables`, v); toast("Added"); reload(); } });
        if (q("[data-edit]")) { const x = find(b.id, q("[data-edit]").dataset.edit); return formModal({ title: "Edit deliverable", kicker: b.client_name, fields: FIELDS(b), values: x, onSubmit: async (v) => { await api.patch(`/bookings/${b.id}/deliverables/${x.id}`, v); toast("Saved"); reload(); } }); }
        if (q("[data-rm]")) { const x = find(b.id, q("[data-rm]").dataset.rm); if (await confirmBox({ title: "Delete deliverable?", message: `“${esc(x.title)}” will be removed from the database.`, confirm: "Delete", danger: true })) { try { await api.delete(`/bookings/${b.id}/deliverables/${x.id}`); toast("Deleted"); reload(); } catch (er) { toast(errMsg(er), true); } } return; }
        if (q("[data-chk]")) { const x = find(b.id, q("[data-chk]").dataset.chk);
          if (done(x)) { if (await confirmBox({ title: "Reopen this deliverable?", message: "It goes back to pending.", confirm: "Reopen" })) act(null, async () => { await api.patch(`/bookings/${b.id}/deliverables/${x.id}`, { status: "pending", delivered_on: null }); reload(); }, "Reopened"); return; }
          return formModal({ title: "Mark as delivered", kicker: `${b.client_name} · ${x.title}`, submit: "Mark complete", fields: [{ name: "delivered_on", label: "Delivered on", type: "date", required: true, value: ymd() }, { name: "link_url", label: "Delivery link (Drive etc.)", full: true }, { name: "assignee", label: "Delivered by" }, { name: "notes", label: "Notes", full: true }], values: { link_url: x.link_url, assignee: x.assignee, notes: x.notes },
            onSubmit: async (v) => { await api.patch(`/bookings/${b.id}/deliverables/${x.id}`, { ...v, status: "delivered" }); toast("Marked as delivered"); reload(); } }); }
      };
    } };
});
