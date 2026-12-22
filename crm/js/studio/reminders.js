/* Call reminders on leads: ⏰ icon beside the lead's name, the phone notification at that time,
   "Reminders today" on the dashboard, Done ✓ / Snooze. Server: functions/_lib/lead-reminders.js. */
import { api } from "./core.js";
import { formModal } from "./v-book.js";
import { $, $$, esc, toast, overlay, pickOption, confirmBox, ic } from "./ui.js";
import { firstName } from "./names.js";

const IST = 330 * 60000;
const istNow = () => new Date(Date.now() + IST);                                  // "wall clock" in India, read with getUTC*
const ymdOf = (z) => z.toISOString().slice(0, 10);
export const istIso = (ymd, hhmm) => new Date(`${ymd}T${hhmm}:00+05:30`).toISOString();   // date + time typed in India → UTC
const addD = (ymd, n) => ymdOf(new Date(new Date(ymd + "T00:00:00Z").getTime() + n * 864e5));
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const remWhen = (iso) => { const z = new Date(new Date(iso).getTime() + IST), today = ymdOf(istNow()), d = ymdOf(z);
  let h = z.getUTCHours(); const m = z.getUTCMinutes(), ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12;
  const t = `${h}${m ? ":" + String(m).padStart(2, "0") : ""} ${ap}`;
  return d === today ? `Today ${t}` : d === addD(today, 1) ? `Tomorrow ${t}` : `${z.getUTCDate()} ${MON[z.getUTCMonth()]}, ${t}`; };
const waNum = (p) => { const d = String(p).replace(/\D/g, ""); return d.length === 10 ? "91" + d : d; };
export const isLate = (r) => r.status === "open" && new Date(r.due) <= new Date();

/* Quick times (India time): this evening 7 pm (until 7 pm), tomorrow 11 am, Sunday 11 am. */
function quickTimes() {
  const z = istNow(), today = ymdOf(z), out = [];
  if (z.getUTCHours() < 19) out.push(["This evening 7 pm", today, "19:00"]);
  out.push(["Tomorrow 11 am", addD(today, 1), "11:00"]);
  const toSun = (7 - z.getUTCDay()) % 7 || 7; out.push(["Sunday 11 am", addD(today, toSun), "11:00"]);
  return out;
}

/* Time picker in the CRM's own style (the phone's built-in clock looked out of place):
   hours 1–12, minutes in 15s, AM / PM, then Set. The form keeps the value as HH:MM in a hidden field. */
const t12 = (hhmm) => { let [h, m] = String(hhmm || "11:00").split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return { h, m, ap, label: `${h}:${String(m).padStart(2, "0")} ${ap}` }; };
function pickTime(cur) {
  return new Promise((res) => {
    let { h, m, ap } = t12(cur); if (![0, 15, 30, 45].includes(m)) m = Math.round(m / 15) * 15 % 60;
    let done = false; const fin = (v) => { if (done) return; done = true; res(v); };
    const o = overlay({ kicker: "Reminder", title: "Pick a time", onClose: () => fin(null),
      body: `<div class="tp"><div class="tp-now" id="tpn"></div>
        <label class="tp-l">Hour</label><div class="tp-g h">${Array.from({ length: 12 }, (_, i) => `<button type="button" class="chip" data-h="${i + 1}">${i + 1}</button>`).join("")}</div>
        <label class="tp-l">Minutes</label><div class="tp-g m">${[0, 15, 30, 45].map((x) => `<button type="button" class="chip" data-m="${x}">:${String(x).padStart(2, "0")}</button>`).join("")}</div>
        <div class="seg tp-ap">${["am", "pm"].map((x) => `<button type="button" data-ap="${x}">${x.toUpperCase()}</button>`).join("")}</div></div>`,
      footer: `<button class="btn ghost" data-c>Cancel</button><button class="btn ghost" data-s>Set time</button>` });
    const draw = () => { $$("[data-h]", o.box).forEach((b) => b.classList.toggle("on", +b.dataset.h === h)); $$("[data-m]", o.box).forEach((b) => b.classList.toggle("on", +b.dataset.m === m)); $$("[data-ap]", o.box).forEach((b) => b.classList.toggle("on", b.dataset.ap === ap)); $("#tpn", o.box).textContent = `${h}:${String(m).padStart(2, "0")} ${ap}`; };
    o.box.addEventListener("click", (e) => { const b = e.target.closest("[data-h],[data-m],[data-ap]"); if (b) { if (b.dataset.h) h = +b.dataset.h; if (b.dataset.m) m = +b.dataset.m; if (b.dataset.ap) ap = b.dataset.ap; draw(); } });
    $("[data-c]", o.box).onclick = () => o.close();
    $("[data-s]", o.box).onclick = () => { const H = (h % 12) + (ap === "pm" ? 12 : 0); fin(`${String(H).padStart(2, "0")}:${String(m).padStart(2, "0")}`); o.close(); };
    draw();
  });
}
/* Turns the form's time box into a tap-to-pick field that opens pickTime(). */
function timeField(form, onChange) {
  const t = form.time; t.type = "hidden";
  t.insertAdjacentHTML("afterend", `<button type="button" class="in tbtn">${ic("alarm")}<span></span></button>`);
  const btn = t.nextElementSibling, show = () => { $("span", btn).textContent = t12(t.value).label; };
  btn.onclick = async () => { const v = await pickTime(t.value); if (v) { t.value = v; show(); onChange?.(); } };
  show(); return show;
}

/* New reminder for a lead. */
export function newReminder(l, onSaved) {
  const q = quickTimes();
  formModal({ title: "Remind me", kicker: l.customer_name || "Lead", submit: "Save reminder",
    values: { date: q[0][1], time: q[0][2], note: "" },
    fields: [{ name: "date", label: "Date", type: "date", required: true }, { name: "time", label: "Time", type: "time", required: true },
      { name: "note", label: "What to talk about (optional)", type: "textarea", full: true, placeholder: "e.g. Father decides; discuss album + drone" }],
    onOpen: (form) => {
      const showT = timeField(form, () => $$("[data-qd]", form).forEach((x) => x.classList.toggle("on", x.dataset.qd === form.date.value && x.dataset.qt === form.time.value)));
      form.insertAdjacentHTML("afterbegin", `<div class="fld" style="grid-column:1/-1"><label>Quick pick</label><div class="row remq">${q.map(([lab, d, t], i) => `<button type="button" class="chip ${i ? "" : "on"}" data-qd="${d}" data-qt="${t}">${lab}</button>`).join("")}</div></div>`);
      form.addEventListener("click", (e) => { const b = e.target.closest("[data-qd]"); if (!b) return;
        form.date.value = b.dataset.qd; form.date.dispatchEvent(new Event("input", { bubbles: true })); form.time.value = b.dataset.qt; showT();
        $$("[data-qd]", form).forEach((x) => x.classList.toggle("on", x === b)); });
      form.addEventListener("input", (e) => { if (e.target.name === "date" || e.target.name === "time") $$("[data-qd]", form).forEach((x) => x.classList.toggle("on", x.dataset.qd === form.date.value && x.dataset.qt === form.time.value)); });
    },
    onSubmit: async (v) => {
      const due = istIso(v.date, v.time);
      if (new Date(due) < new Date(Date.now() - 60000)) throw new Error("That time has already passed.");
      await api.post("/reminders", { session_id: l.session_id, due_at: due, note: v.note });
      toast(`Reminder set · ${remWhen(due)}`); onSaved?.();
    } });
}

/* Snooze: +1 hour, tomorrow 11 am, or pick a time. */
export async function snooze(r, onDone) {
  const pick = await pickOption({ title: "Snooze reminder", kicker: r.name || "Reminder", options: [
    { id: "h", label: "1 hour later", hint: remWhen(new Date(Date.now() + 3600e3).toISOString()) },
    { id: "t", label: "Tomorrow 11 am", hint: "" }, { id: "p", label: "Pick a time", hint: "Any date and time" }] });
  if (!pick) return;
  const tm = addD(ymdOf(istNow()), 1);
  const move = async (due) => { await api.patch("/reminders/" + r.id, { due_at: due }); toast(`Snoozed · ${remWhen(due)}`); onDone?.(); };
  if (pick === "h") return move(new Date(Date.now() + 3600e3).toISOString());
  if (pick === "t") return move(istIso(tm, "11:00"));
  formModal({ title: "Snooze to", kicker: r.name || "Reminder", submit: "Snooze", values: { date: tm, time: "11:00" },
    fields: [{ name: "date", label: "Date", type: "date", required: true }, { name: "time", label: "Time", type: "time", required: true }],
    onOpen: (form) => timeField(form),
    onSubmit: async (v) => move(istIso(v.date, v.time)) });
}
export async function markDone(r, onDone) { await api.patch("/reminders/" + r.id, { done: true }); toast("Done · saved in Activity"); onDone?.(); }

/* One reminder row (dashboard and lead): time · name · note · call · Done · Snooze. */
export const remRow = (r, { lead = true } = {}) => { const late = isLate(r), p = String(r.phone || "").replace(/[^\d+]/g, "");
  return `<div class="li remr ${late ? "late" : ""} ${r.status === "done" ? "done" : ""}" data-rid="${esc(r.id)}"><span class="remt">${esc(remWhen(r.due))}${late ? "<i>missed</i>" : ""}</span>
  <div class="t">${lead ? `<a href="#/leads?from=overview&open=${encodeURIComponent(r.sid)}" style="color:inherit;text-decoration:none"><b class="remn">${esc(r.name)}${r.city ? `<em> · ${esc(r.city)}</em>` : ""}</b></a>` : ""}<span class="remnote">${r.note ? esc(r.note) : "No note"}</span></div>
  ${r.status === "done" ? `<span class="mo ok">Done</span>` : `<div class="rema">${p && lead ? `<a class="btn ghost s ico" href="https://wa.me/${esc(waNum(p))}?text=${encodeURIComponent(`Hi ${r.greet || firstName(r.name)} 😊`)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ic("wa")}</a><a class="btn ghost s ico" href="tel:${esc(p)}" aria-label="Call">${ic("phone")}</a>` : ""}<button type="button" class="btn ghost s" data-rsn>Snooze</button><button type="button" class="btn ghost s remdone" data-rdone>✓ Done</button></div>`}</div>`; };

/* Clicks for Done / Snooze / delete inside any container that shows remRow()s. */
export function bindRows(box, list, reload) {
  box.addEventListener("click", async (e) => {
    const row = e.target.closest("[data-rid]"); if (!row) return; const r = list().find((x) => x.id === row.dataset.rid); if (!r) return;
    try {
      if (e.target.closest("[data-rdone]")) { e.preventDefault(); await markDone(r, reload); }
      else if (e.target.closest("[data-rsn]")) { e.preventDefault(); await snooze(r, reload); }
      else if (e.target.closest("[data-rdel]")) { e.preventDefault(); if (await confirmBox({ title: "Delete this reminder?", message: "It won't notify you.", confirm: "Delete", danger: true })) { await api.delete("/reminders/" + r.id); toast("Reminder deleted"); reload?.(); } }
    } catch (er) { toast(er.message || "Couldn't update the reminder", true); }
  });
}

/* ⏰ on a lead: its reminders, or straight to a new one. */
export async function leadReminders(l, onChange) {
  let list = (await api.get("/reminders?session_id=" + encodeURIComponent(l.session_id))).reminders.filter((r) => r.status === "open");
  if (!list.length) return newReminder(l, onChange);
  const o = overlay({ key: "rem", kicker: l.customer_name || "Lead", title: "Reminders", body: `<div id="rml"></div><button type="button" class="btn ghost" id="rmadd" style="margin-top:14px;width:100%">+ New reminder</button>` });
  const draw = () => { $("#rml", o.box).innerHTML = list.map((r) => remRow(r, { lead: false }).replace('<div class="rema">', `<div class="rema"><button type="button" class="btn ghost s" data-rdel aria-label="Delete">Delete</button>`)).join("") || '<p class="mut">No reminders.</p>'; };
  const reload = async () => { list = (await api.get("/reminders?session_id=" + encodeURIComponent(l.session_id))).reminders.filter((r) => r.status === "open"); draw(); onChange?.(); };
  draw(); bindRows(o.box, () => list, reload);
  $("#rmadd", o.box).onclick = () => newReminder(l, reload);
}
