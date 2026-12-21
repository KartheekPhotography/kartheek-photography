/* Call reminders on leads: ⏰ icon beside the lead's name, the phone notification at that time,
   "Reminders today" on the dashboard, Done ✓ / Snooze. Server: functions/_lib/lead-reminders.js. */
import { api } from "./core.js";
import { formModal } from "./v-book.js";
import { $, $$, esc, toast, overlay, pickOption, confirmBox, ic } from "./ui.js";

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
export const isLate = (r) => r.status === "open" && new Date(r.due) <= new Date();

/* Quick times (India time): this evening 7 pm (until 7 pm), tomorrow 11 am, Sunday 11 am. */
function quickTimes() {
  const z = istNow(), today = ymdOf(z), out = [];
  if (z.getUTCHours() < 19) out.push(["This evening 7 pm", today, "19:00"]);
  out.push(["Tomorrow 11 am", addD(today, 1), "11:00"]);
  const toSun = (7 - z.getUTCDay()) % 7 || 7; out.push(["Sunday 11 am", addD(today, toSun), "11:00"]);
  return out;
}

/* New reminder for a lead. */
export function newReminder(l, onSaved) {
  const q = quickTimes();
  formModal({ title: "Remind me", kicker: l.customer_name || "Lead", submit: "Save reminder",
    values: { date: q[0][1], time: q[0][2], note: "" },
    fields: [{ name: "date", label: "Date", type: "date", required: true }, { name: "time", label: "Time", type: "time", required: true },
      { name: "note", label: "What to talk about (optional)", type: "textarea", full: true, placeholder: "e.g. Father decides; discuss album + drone" }],
    onOpen: (form) => {
      form.insertAdjacentHTML("afterbegin", `<div class="fld" style="grid-column:1/-1"><label>Quick pick</label><div class="row remq">${q.map(([lab, d, t], i) => `<button type="button" class="chip ${i ? "" : "on"}" data-qd="${d}" data-qt="${t}">${lab}</button>`).join("")}</div></div>`);
      form.addEventListener("click", (e) => { const b = e.target.closest("[data-qd]"); if (!b) return;
        form.date.value = b.dataset.qd; form.date.dispatchEvent(new Event("input", { bubbles: true })); form.time.value = b.dataset.qt;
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
    onSubmit: async (v) => move(istIso(v.date, v.time)) });
}
export async function markDone(r, onDone) { await api.patch("/reminders/" + r.id, { done: true }); toast("Done · saved in Activity"); onDone?.(); }

/* One reminder row (dashboard and lead): time · name · note · call · Done · Snooze. */
export const remRow = (r, { lead = true } = {}) => { const late = isLate(r), p = String(r.phone || "").replace(/[^\d+]/g, "");
  return `<div class="li remr ${late ? "late" : ""} ${r.status === "done" ? "done" : ""}" data-rid="${esc(r.id)}"><span class="remt">${esc(remWhen(r.due))}${late ? "<i>missed</i>" : ""}</span>
  <div class="t">${lead ? `<a href="#/leads?from=overview&open=${encodeURIComponent(r.sid)}" style="color:inherit;text-decoration:none"><b>${esc(r.name)}${r.city ? ` <span class="mut sm">· ${esc(r.city)}</span>` : ""}</b></a>` : ""}<span>${r.note ? esc(r.note) : '<span class="mut">No note</span>'}</span></div>
  ${r.status === "done" ? `<span class="mo ok">Done</span>` : `<div class="rema">${p && lead ? `<a class="btn ghost s ico" href="tel:${esc(p)}" aria-label="Call">${ic("phone")}</a>` : ""}<button type="button" class="btn ghost s" data-rsn>Snooze</button><button type="button" class="btn s" data-rdone>✓ Done</button></div>`}</div>`; };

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
