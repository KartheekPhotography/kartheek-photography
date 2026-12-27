/* CRM API handlers (bookings, clients, quotations, invoices, emails, settings, overview). */
import {
  nowText, uid, int, text, isoDate, istParts, addDays, COST_COMPONENTS, LEAD_STATUSES, isValidEmail,
  allocateMilestones, priceQuote, bookingMoney, audit, getSettings, nextInvoiceNumber, purgeClient, binClient, binSimple, restoreBin, toBin,
} from "./crm-core.js";
import { sendEmail, logFailedEmail } from "./email.js";
import { quotationEmail, invoiceEmail, paymentReminderEmail, driveLinkEmail, termSheetEmail } from "./emailTemplates.js";
import { standardStages, splitByPct, termStages, detectCase, STAGES } from "./term-sheet.js";
import pdf from "./pdf.js";
import { buildCatalog, termsFor } from "./catalog.js";
import { notify, getPrefs, setPrefs, runReminders } from "./notify.js";
import { normEmail } from "./lead-match.js";
import { cleanPhone, phoneValid } from "./phone.js";
import { runWordingUpdate } from "./wording-v2.js";
import { shortDoc, quoteText, invoiceText, reminderText, termText, driveText, eventsLabel, firstName } from "./wa.js";
import { syncInBackground, syncMetaEvents, metaStatus } from "./meta-capi.js";
import { listReminders, addReminder, moveReminder, doneReminder, deleteReminder } from "./lead-reminders.js";
import { freshEnv } from "./fresh-db.js";

const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" } });
const fail = (status, code, message) => json(status, { success: false, code, message: message || code });
const ok = (data = {}) => json(200, { success: true, ...data });
const all = async (env, sql, ...b) => (await env.DB.prepare(sql).bind(...b).all()).results || [];
const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();
const run = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).run();
const parse = (s, d) => { try { return JSON.parse(s); } catch { return d; } };

function toBase64(bytes) {
  let s = ""; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}
const safeName = (s) => String(s || "client").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "client";
const dmy = (ymd) => ymd ? ymd.split("-").reverse().join("-") : "";
const pdfResponse = (bytes, filename) => new Response(bytes, { status: 200, headers: {
  "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store, private" } });

/* ------------------------------------------------------------------ */
/* Child collections of a booking: generic validated CRUD              */
/* ------------------------------------------------------------------ */
const ENUM = (...v) => (x) => (v.includes(String(x)) ? String(x) : undefined);
const D = (x) => (x === "" || x === null ? null : isoDate(x) || undefined);
const T = (n) => (x) => text(x, n);
const I = (x) => (x === "" || x === null ? 0 : int(x));
const IN = (x) => (x === "" || x === null ? null : int(x));
const URLV = (x) => { const s = text(x, 500); if (!s) return null; return /^https?:\/\/\S+$/i.test(s) ? s : undefined; };
const COLLECTIONS = {
  events: { table: "booking_events", order: "event_date IS NULL, event_date, sort_order", fields: {
    title: T(160), event_key: T(60), event_date: D, start_time: T(20), venue: T(200), city: T(120), team_notes: T(1000),
    status: ENUM("planned", "done", "cancelled"), sort_order: I }, required: ["title"] },
  costs: { table: "booking_costs", order: "rowid", fields: {
    component: ENUM("albums", "primary_team", "secondary_team", "travelling", "live", "led_screens", "editing", "other"),
    label: T(160), planned_amount: I, actual_amount: IN, paid_amount: I, payee: T(160), paid_on: D, notes: T(500), event_id: T(60) }, required: ["component"] },
  milestones: { table: "payment_milestones", order: "sort_order, due_date", fields: { label: T(160), due_date: D, amount: I, sort_order: I, terms: T(500) }, required: ["label", "amount"] },
  payments: { table: "payments", order: "received_on, created_at", fields: {
    received_on: D, amount: I, mode: T(40), reference: T(120), note: T(500), milestone_id: T(60), invoice_id: T(60) }, required: ["received_on", "amount"] },
  deliverables: { table: "deliverables", order: "due_date, created_at", fields: {
    kind: T(40), title: T(160), status: ENUM("pending", "in_progress", "ready", "delivered"), due_date: D, delivered_on: D,
    link_url: URLV, assignee: T(80), notes: T(500), event_id: T(60) }, required: ["title"] },
};

function cleanFields(cfg, body, creating) {
  const out = {};
  for (const [k, fn] of Object.entries(cfg.fields)) {
    if (body[k] === undefined) continue;
    const v = fn(body[k]);
    if (v === undefined) throw Object.assign(new Error("invalid_" + k), { code: "invalid_" + k });
    out[k] = v;
  }
  if (creating) for (const r of cfg.required) if (out[r] === undefined || out[r] === "" || out[r] === null) throw Object.assign(new Error("missing_" + r), { code: "missing_" + r });
  return out;
}

/* ---------- Payment screenshots (proof), kept privately in R2 next to the quotation PDFs ----------
   payments/{booking}/{payment}/{time}-{rand}.jpg   ·   payments/{booking}/unlinked/… for screenshots kept after their payment was deleted */
const R2 = (env) => env.QUOTE_PDFS || null;
const IMG_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
async function r2List(env, prefix) {
  const b = R2(env); if (!b) return [];
  const out = []; let cursor;
  do { const r = await b.list({ prefix, cursor, include: ["customMetadata"] }); out.push(...r.objects); cursor = r.truncated ? r.cursor : null; } while (cursor);
  return out;
}
async function r2DeletePrefix(env, prefix) { const b = R2(env); if (!b) return 0; const objs = await r2List(env, prefix); for (let i = 0; i < objs.length; i += 500) await b.delete(objs.slice(i, i + 500).map((o) => o.key)); return objs.length; }
async function listProofs(env, bookingId) {
  return (await r2List(env, `payments/${bookingId}/`)).map((o) => ({ key: o.key, payment_id: o.key.split("/")[2] === "unlinked" ? null : o.key.split("/")[2], size: o.size, uploaded: (o.uploaded instanceof Date ? o.uploaded.toISOString() : String(o.uploaded || "")).replace("T", " ").slice(0, 19), name: o.customMetadata?.name || "" }))
    .sort((a, b) => a.uploaded.localeCompare(b.uploaded));
}
async function addProof(env, bookingId, paymentId, body) {
  const b = R2(env); if (!b) return fail(503, "storage_not_ready", "Screenshot storage is not connected.");
  if (!(await one(env, `SELECT id FROM payments WHERE id=? AND booking_id=?`, paymentId, bookingId))) return fail(404, "payment_not_found");
  const type = text(body.type, 40), ext = IMG_TYPES[type];
  if (!ext) return fail(400, "bad_type", "Only JPG, PNG or WebP images.");
  let bytes; try { bytes = Uint8Array.from(atob(String(body.data || "").replace(/^data:[^,]+,/, "")), (c) => c.charCodeAt(0)); } catch { return fail(400, "bad_image"); }
  if (!bytes.length || bytes.length > 4 * 1024 * 1024) return fail(400, "too_big", "That image is too large (max 4 MB).");
  const key = `payments/${bookingId}/${paymentId}/${Date.now()}-${uid().slice(0, 8)}.${ext}`;
  await b.put(key, bytes, { httpMetadata: { contentType: type }, customMetadata: { name: text(body.name, 120) || "" } });
  await audit(env, "add_payment_proof", "booking", bookingId, { payment: paymentId, key });
  return ok({ key });
}
const proofKeyOk = (k) => /^(trash\/)?payments\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(k || "");
async function r2Move(env, from, to) { const b = R2(env), g = await b.get(from); if (!g) return false; await b.put(to, await g.arrayBuffer(), { httpMetadata: g.httpMetadata, customMetadata: g.customMetadata }); await b.delete(from); return true; }
/* Deleting a screenshot moves it to the Recycle bin (file kept under trash/ in R2) — restorable until you delete it there. */
async function trashProofs(env, bookingId, keys) {
  if (!keys.length) return null;
  const moved = [];
  for (const key of keys) if (await r2Move(env, key, "trash/" + key)) moved.push({ key, trash: "trash/" + key });
  if (!moved.length) return null;
  const bk = await one(env, `SELECT c.name FROM bookings b LEFT JOIN clients c ON c.id=b.client_id WHERE b.id=?`, bookingId);
  const pid = moved[0].key.split("/")[2], pay = pid !== "unlinked" ? await one(env, `SELECT amount, received_on FROM payments WHERE id=?`, pid) : null;
  const id = uid();
  await run(env, `INSERT INTO recycle_bin (id, kind, label, sub, item_count, data, deleted_at) VALUES (?, 'screenshot', ?, ?, ?, ?, ?)`, id,
    `${moved.length > 1 ? moved.length + " payment screenshots" : "Payment screenshot"} · ${bk?.name || "Couple"}`,
    pay ? `₹${Math.round(pay.amount).toLocaleString("en-IN")} payment · ${dmy(pay.received_on)}` : "Payment already deleted", moved.length,
    JSON.stringify({ booking_id: bookingId, proofs: moved }), nowText());
  return id;
}
/* Restore from the Bin: back on its payment (or with the couple's kept screenshots if that payment is gone). */
async function untrashProofs(env, item) {
  let d = {}; try { d = JSON.parse(item.data || "{}"); } catch {}
  for (const p of d.proofs || []) {
    const pid = p.key.split("/")[2];
    const live = pid !== "unlinked" && await one(env, `SELECT id FROM payments WHERE id=?`, pid);
    await r2Move(env, p.trash, live || pid === "unlinked" ? p.key : p.key.replace(`/${pid}/`, "/unlinked/"));
  }
}
/* A payment was deleted: its screenshots are deleted, or kept as "unlinked" for that couple. */
async function proofsAfterPaymentDelete(env, bookingId, paymentId, keep) {
  const b = R2(env); if (!b) return;
  const objs = await r2List(env, `payments/${bookingId}/${paymentId}/`);
  if (!keep) { await trashProofs(env, bookingId, objs.map((o) => o.key)); return; }
  for (const o of objs) await r2Move(env, o.key, o.key.replace(`/${paymentId}/`, "/unlinked/"));
}
/* A payment and its invoice live and die together: deleting either one moves BOTH to the Recycle bin as one item
   (with the payment's screenshots, unless you keep them for the couple), so the stage unticks; Restore brings both back. */
async function binPayments(env, bookingId, paymentIds, invoiceIds, keepProofs) {
  const pays = paymentIds.length ? await all(env, `SELECT * FROM payments WHERE id IN (${paymentIds.map(() => "?").join(",")})`, ...paymentIds) : [];
  const invs = invoiceIds.length ? await all(env, `SELECT * FROM invoices WHERE id IN (${invoiceIds.map(() => "?").join(",")})`, ...invoiceIds) : [];
  const bk = await one(env, `SELECT c.name FROM bookings b LEFT JOIN clients c ON c.id=b.client_id WHERE b.id=?`, bookingId);
  const amt = pays.reduce((n, p) => n + p.amount, 0) || invs.reduce((n, i) => n + i.invoice_amount, 0);
  const label = `${pays.length ? "Payment" : "Invoice"} ₹${Math.round(amt).toLocaleString("en-IN")} · ${bk?.name || "Couple"}`;
  const sub = [pays.length ? pays.map((p) => dmy(p.received_on)).join(", ") : "", invs.length ? "with invoice " + invs.map((i) => "#" + i.number).join(", ") : ""].filter(Boolean).join(" · ");
  const id = await toBin(env, pays.length ? "payment" : "invoice", label, sub, [
    ...(pays.length ? [{ t: "payments", w: `id IN (${pays.map(() => "?").join(",")})`, b: pays.map((p) => p.id) }] : []),
    ...(invs.length ? [{ t: "invoices", w: `id IN (${invs.map(() => "?").join(",")})`, b: invs.map((i) => i.id) }] : [])]);
  const moved = [];
  if (R2(env)) for (const p of pays) { try { for (const o of await r2List(env, `payments/${bookingId}/${p.id}/`)) {
    if (keepProofs) await r2Move(env, o.key, o.key.replace(`/${p.id}/`, "/unlinked/")); else if (await r2Move(env, o.key, "trash/" + o.key)) moved.push({ key: o.key, trash: "trash/" + o.key }); } } catch (e) { console.error("proofs to bin", e); } }
  if (moved.length) { const it = await one(env, `SELECT data FROM recycle_bin WHERE id=?`, id); const d = parse(it?.data, {}); d.proofs = moved; await run(env, `UPDATE recycle_bin SET data=? WHERE id=?`, JSON.stringify(d), id); }
  await env.DB.batch([...pays.map((p) => env.DB.prepare(`DELETE FROM payments WHERE id=?`).bind(p.id)), ...invs.map((i) => env.DB.prepare(`DELETE FROM invoices WHERE id=?`).bind(i.id))]);
  return id;
}
/* The invoice that was made for this payment (not one of yours it was matched to), if it is still live. */
async function autoInvoiceOf(env, payment) {
  if (!payment?.invoice_id) return null;
  const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, payment.invoice_id);
  return inv && inv.status !== "void" && (parse(inv.snapshot_json, {}) || {}).from_payment === payment.id ? inv : null;
}
/* Deleted for good from the Bin: remove its files from R2 too (quotation PDFs, payment screenshots). */
async function purgeFilesFor(env, item) {
  if (!R2(env)) return;
  let d = {}; try { d = JSON.parse(item.data || "{}"); } catch {}
  for (const q of d.quotes || []) if (q.id) await R2(env).delete(`quotes/${q.id}.pdf`);
  for (const bk of d.bookings || []) if (bk.id) await r2DeletePrefix(env, `payments/${bk.id}/`);
  for (const p of d.proofs || []) if (p.trash) await R2(env).delete(p.trash);
}

async function childCrud(env, bookingId, name, method, childId, body) {
  const cfg = COLLECTIONS[name];
  if (!cfg) return fail(404, "not_found");
  const booking = await one(env, `SELECT id FROM bookings WHERE id=?`, bookingId);
  if (!booking) return fail(404, "booking_not_found");
  const cap = async (amount, excludeId) => {   // payments and payment stages can never add up to more than the agreed total
    if (name !== "payments" && name !== "milestones") return null;
    if (name === "milestones") { const bt = await one(env, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId); return amount > bt.agreed_total ? fail(400, "exceeds_total", `A payment stage cannot be more than the agreed total of ₹${bt.agreed_total.toLocaleString("en-IN")}.`) : null; }
    const b = await one(env, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
    const used = await one(env, `SELECT COALESCE(SUM(amount),0) AS s FROM ${cfg.table} WHERE booking_id=? AND (? IS NULL OR id!=?)`, bookingId, excludeId || null, excludeId || null);
    const left = Math.max(0, b.agreed_total - used.s);
    if (amount > left) return fail(400, "exceeds_total", `${name === "payments" ? "Payments" : "Payment stages"} can't add up to more than the agreed total of ₹${b.agreed_total.toLocaleString("en-IN")}. You can add up to ₹${left.toLocaleString("en-IN")} more.`);
    return null;
  };
  if (method === "POST") {
    const f = cleanFields(cfg, body, true);
    if (name === "payments" && f.amount <= 0) return fail(400, "invalid_amount", "Enter an amount above zero.");
    if (name === "costs" && f.component === "other" && !f.label) return fail(400, "missing_label", "Give this cost a name.");
    const over = await cap(f.amount); if (over) return over;
    if (name === "milestones" && f.sort_order === undefined) f.sort_order = await stageSlot(env, bookingId);
    const id = uid(), cols = ["id", "booking_id", ...Object.keys(f)];
    if (name === "deliverables") { cols.push("updated_at"); f.updated_at = nowText(); }
    await run(env, `INSERT INTO ${cfg.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, id, bookingId, ...Object.keys(f).map((k) => f[k]));
    if (name === "payments") { await audit(env, "record_payment", "booking", bookingId, { amount: f.amount });
      try { const r = await (await invoiceForPayment(env, bookingId, id)).json(); return ok({ id, invoice_id: r.id || null, invoice_number: r.number || null, invoice_matched: !!r.matched }); } catch (e) { console.error("invoice for payment", e); } }
    if (name === "milestones") { const bt = await one(env, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId); await rebalanceAround(env, bookingId, bt.agreed_total, id); }
    return ok({ id });
  }
  const row = await one(env, `SELECT id FROM ${cfg.table} WHERE id=? AND booking_id=?`, childId, bookingId);
  if (!row) return fail(404, "not_found");
  if (method === "PATCH") {
    const f = cleanFields(cfg, body, false);
    if (f.amount !== undefined) { const over = await cap(f.amount, childId); if (over) return over; }
    if (name === "deliverables") f.updated_at = nowText();
    const keys = Object.keys(f);
    if (!keys.length) return fail(400, "no_valid_fields");
    const payBefore = name === "payments" ? await one(env, `SELECT * FROM payments WHERE id=?`, childId) : null;
    const before = name === "events" && f.event_date !== undefined ? await one(env, `SELECT event_date FROM booking_events WHERE id=?`, childId) : null;
    await run(env, `UPDATE ${cfg.table} SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), childId);
    if (before && f.event_date && before.event_date !== f.event_date) await dateFromEvent(env, bookingId, childId, before.event_date, f.event_date);
    if (payBefore) await paymentInvoiceAfter(env, bookingId, payBefore, false);
    if (name === "milestones" && f.amount !== undefined) { const bt = await one(env, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId); await rebalanceAround(env, bookingId, bt.agreed_total, childId); }
    return ok();
  }
  if (method === "DELETE") {
    if (name === "milestones") {   // keep at least one payment stage; the last one absorbs the full total
      const n = await one(env, `SELECT COUNT(*) AS c FROM payment_milestones WHERE booking_id=?`, bookingId);
      if (n.c <= 1) return fail(400, "last_milestone", "At least one payment stage must remain. Edit it instead.");
    }
    if (name === "payments") {   /* the payment and the invoice made for it go to the Recycle bin together; the stage unticks */
      const p = await one(env, `SELECT * FROM payments WHERE id=?`, childId), inv = await autoInvoiceOf(env, p);
      if (p && !inv) await paymentInvoiceAfter(env, bookingId, p, true);   /* an invoice of yours it was matched to goes back to unpaid */
      await binPayments(env, bookingId, [childId], inv ? [inv.id] : [], body?.proofs === "keep");
      await audit(env, "delete_payment", "booking", bookingId, {}); return ok({ invoice_number: inv?.number || null });
    }
    if (name === "costs") await audit(env, "delete_cost", "booking", bookingId, { cost_id: childId });   /* removed for good (Dec 2026); defaults are not added back */
    await run(env, `DELETE FROM ${cfg.table} WHERE id=?`, childId);
    if (name === "milestones") { const b = await one(env, `SELECT agreed_total FROM bookings WHERE id=?`, bookingId);
      /* the removed stage's amount goes to the Final stage (if the Final stage itself was removed, every stage keeps its share) */
      const ms = await all(env, `SELECT id, amount, label FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, bookingId);
      const fin = [...ms].reverse().find((x) => isFinalStage(x.label)), diff = b.agreed_total - ms.reduce((n, x) => n + x.amount, 0);
      if (fin && fin.amount + diff >= 0) await run(env, `UPDATE payment_milestones SET amount=? WHERE id=?`, fin.amount + diff, fin.id);
      else await rebalanceMilestones(env, bookingId, b.agreed_total); }
    if (name === "payments") await audit(env, "delete_payment", "booking", bookingId, {});
    return ok();
  }
  return fail(405, "method_not_allowed");
}

/* ------------------------------------------------------------------ */
/* Bookings                                                            */
/* ------------------------------------------------------------------ */
/* A lead that is no longer Booked has no live booking: cancel any left over (kept under Cancelled, nothing deleted). */
async function reconcileUnbooked(env) {
  try { await env.DB.prepare(`UPDATE bookings SET status='cancelled', updated_at=? WHERE status IN ('booked','in_progress') AND client_id IN (
      SELECT c.id FROM clients c JOIN lead_crm lc ON lc.session_id=c.source_session_id WHERE lc.lead_status!='Booked')`).bind(nowText()).run(); } catch {}
}
async function listBookings(env) {
  await reconcileUnbooked(env);
  const rows = await all(env, `SELECT b.id, b.title, b.event_type, b.status, b.booked_on, b.agreed_total, b.discount_total, b.client_id,
      c.name AS client_name, c.partner_name, c.phone, c.email, c.city,
      (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
      (SELECT COALESCE(SUM(COALESCE(actual_amount,planned_amount)),0) FROM booking_costs k WHERE k.booking_id=b.id) AS cost,
      (SELECT COALESCE(SUM(COALESCE(paid_amount,0)),0) FROM booking_costs k WHERE k.booking_id=b.id) AS exp_paid,
      (SELECT COALESCE(SUM(MAX(0, COALESCE(actual_amount,planned_amount,0) - COALESCE(paid_amount,0))),0) FROM booking_costs k WHERE k.booking_id=b.id) AS exp_pending,
      (SELECT MIN(event_date) FROM booking_events e WHERE e.booking_id=b.id AND e.event_date >= date('now','+5 hours','+30 minutes') AND e.status!='cancelled') AS next_event,
      (SELECT title FROM booking_events e WHERE e.booking_id=b.id AND e.event_date >= date('now','+5 hours','+30 minutes') AND e.status!='cancelled' ORDER BY e.event_date LIMIT 1) AS next_event_title,
      (SELECT MIN(event_date) FROM booking_events e WHERE e.booking_id=b.id) AS first_event,
      (SELECT MAX(event_date) FROM booking_events e WHERE e.booking_id=b.id) AS last_event,
      (SELECT COUNT(*) FROM deliverables d WHERE d.booking_id=b.id) AS dv_total,
      (SELECT COUNT(*) FROM deliverables d WHERE d.booking_id=b.id AND d.status='delivered') AS dv_done
    FROM bookings b JOIN clients c ON c.id=b.client_id ORDER BY COALESCE(next_event, first_event, b.created_at) ASC LIMIT 2000`);
  return ok({ bookings: rows.map((r) => ({ ...r, due: Math.max(0, r.agreed_total - r.paid), profit: r.agreed_total - r.cost,
    margin: r.agreed_total > 0 ? Math.round((r.agreed_total - r.cost) / r.agreed_total * 100) : 0,
    profit_left: (r.agreed_total - r.cost) - (r.paid - r.exp_paid) })) });   /* same formula as the booking page (Dec 2026) */
}

/* Default cost rows (Dec 2026): a new booking starts with every component except Live streaming and LED screens (add those when
   needed). They are added once per booking only, so a component you remove is not put back. */
const DEFAULT_COSTS = COST_COMPONENTS.filter(([k]) => k !== "live" && k !== "led_screens");
async function ensureCostRows(env, bookingId, costs) {
  const key = "costs_init:" + bookingId;
  if (costs.length || await one(env, `SELECT 1 AS x FROM crm_settings WHERE key=?`, key).catch(() => null)) {
    if (!costs.length) return costs;
    await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES (?, '1', datetime('now')) ON CONFLICT(key) DO NOTHING`, key).catch(() => {});
    return costs;
  }
  await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES (?, '1', datetime('now')) ON CONFLICT(key) DO NOTHING`, key).catch(() => {});
  const missing = DEFAULT_COSTS;
  await env.DB.batch(missing.map(([k, label]) => env.DB.prepare(
    `INSERT INTO booking_costs (id, booking_id, component, label, planned_amount) VALUES (?, ?, ?, ?, 0)`).bind(uid(), bookingId, k, label)));
  return all(env, `SELECT * FROM booking_costs WHERE booking_id=? ORDER BY rowid`, bookingId);
}

async function bookingDetail(env, id) {
  const booking = await one(env, `SELECT * FROM bookings WHERE id=?`, id);
  if (!booking) return null;
  const client = await one(env, `SELECT * FROM clients WHERE id=?`, booking.client_id);
  const [events, costs0, milestones, payments, invoices, deliverables, quotes, notes] = await Promise.all([
    all(env, `SELECT * FROM booking_events WHERE booking_id=? ORDER BY event_date IS NULL, event_date, sort_order, rowid`, id),   /* by date; events without a date (Date TBD) last */
    all(env, `SELECT * FROM booking_costs WHERE booking_id=? ORDER BY rowid`, id),
    all(env, `SELECT * FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date`, id),
    all(env, `SELECT * FROM payments WHERE booking_id=? ORDER BY received_on DESC, created_at DESC`, id),
    all(env, `SELECT id, number, issued_on, due_date, invoice_amount, total_amount, paid_amount, amount_due, status, sent_at, billed_email FROM invoices WHERE booking_id=? ORDER BY issued_on DESC, number DESC`, id),
    all(env, `SELECT * FROM deliverables WHERE booking_id=? ORDER BY due_date, created_at`, id),
    all(env, `SELECT id, version, status, event_date, subtotal, discount_amount, total, sent_at, created_at, notes FROM crm_quotes WHERE client_id=? OR booking_id=? ORDER BY version DESC, created_at DESC`, booking.client_id, id),
    all(env, `SELECT * FROM crm_notes WHERE entity_type='booking' AND entity_id=? ORDER BY created_at DESC`, id),
  ]);
  const costs = await ensureCostRows(env, id, costs0);
  const websiteQuotes = client.source_session_id
    ? (await all(env, `SELECT id, revision, status, event_date, quote_json, created_at, updated_at FROM quotes WHERE session_id=? ORDER BY updated_at DESC`, client.source_session_id))
        .map((q) => ({ id: q.id, revision: q.revision, status: q.status, event_date: q.event_date, total: Number(parse(q.quote_json, {}).total) || 0, created_at: q.created_at, updated_at: q.updated_at }))
    : [];
  const emails = await all(env, `SELECT id, to_email, kind, subject, status, error, created_at FROM email_log
      WHERE (related_type='booking' AND related_id=?) OR (related_type='invoice' AND related_id IN (SELECT id FROM invoices WHERE booking_id=?))
         OR (related_type='quote' AND related_id IN (SELECT id FROM crm_quotes WHERE booking_id=? OR client_id=?))
      ORDER BY id DESC LIMIT 100`, id, id, id, booking.client_id);
  const money = bookingMoney(booking, payments, costs);
  const wLatest = websiteQuotes[0], applied = wLatest ? await one(env, `SELECT id FROM crm_quotes WHERE source_quote_id=? AND booking_id=?`, wLatest.id, id) : null;
  const pendingWebsiteQuote = wLatest && !applied && wLatest.total > 0 && wLatest.total !== booking.agreed_total ? wLatest : null;
  return { booking, client, events, costs, milestones: allocateMilestones(milestones, money.paid), payments, invoices, deliverables, quotes, websiteQuotes, pendingWebsiteQuote, notes, emails, money,
    termPreview: termStages(milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount })), money.total) };
}

/* Standard deliverables for each event of a quotation (kind, title). Albums belong to the whole booking. */
function deliverablesForLine(l) {
  const key = String(l.key || ""), name = String(l.name || ""), txt = `${name} ${(l.services || []).join(" ")}`;
  const P = (t) => ["photos", t], V = (t) => ["video", t];
  if (key === "prewedding") {
    const vid = /cinematic video song|save[- ]the[- ]date|cinematic video/i.test(txt), pho = /edited photo|slideshow|magazine|invitation image|photos?\b/i.test(txt.replace(/cinematic video/ig, ""));
    const wantV = vid, wantP = pho || !vid;
    return [...(wantP ? [P("Edited photos"), V("Slide show video"), ["other", "Magazine"], P("Wedding invitation image")] : []), ...(wantV ? [V("Cinematic video"), V("Save the date video")] : [])];
  }
  if (key === "engagement" || key === "reception") {
    const ev = key === "engagement" ? "Engagement" : "Reception", four = /\b4\b|four/i.test(name) || /highlights/i.test(txt);
    return four ? [P("Edited pictures"), V(`${ev} highlights video`), V(`${ev} full video`)] : [V(`${ev} full video`), P("Edited pictures")];
  }
  if (["pellikuthuru", "pellikoduku", "vratham"].includes(key)) return [P("Edited pictures")];
  if (key === "haldi" || key.startsWith("haldi")) return [P("Edited pictures"), V("Haldi video")];
  if (key === "wedding") return [V("Wedding highlights video"), P("Edited pictures"), V("Full wedding video")];
  if (key === "mehandi" || key === "sangeeth") return [V("Cinematic video"), P("Edited pictures")];
  if (key === "albums") { const n = /four|\b4\b/i.test(txt) ? 4 : /three|\b3\b/i.test(txt) ? 3 : /two|\b2\b/i.test(txt) ? 2 : 1; return [["album", `${n} ${n > 1 ? "Albums" : "Album"}`]]; }
  return [];
}

/* Create booking + client + events + costs + milestones + deliverables from an accepted CRM quotation. */
async function bookFromQuote(env, quoteId, { title, mode = "" } = {}) {
  const q = await one(env, `SELECT * FROM crm_quotes WHERE id=?`, quoteId);
  if (!q) throw Object.assign(new Error("quote_not_found"), { code: "quote_not_found", status: 404 });
  if (q.booking_id) return { booking_id: q.booking_id, existing: true };
  const payload = parse(q.lines_json, {});
  const lines = Array.isArray(payload) ? payload : payload.lines || [];
  let client = q.client_id ? await one(env, `SELECT * FROM clients WHERE id=?`, q.client_id) : null;
  if (!client && q.session_id) client = await one(env, `SELECT * FROM clients WHERE source_session_id=?`, q.session_id);
  if (!client) throw Object.assign(new Error("client_missing"), { code: "client_missing", status: 400 });
  /* The couple is already booked: a revised quotation updates that booking (payments, invoices and screenshots stay). Never a second booking unless asked. */
  if (mode !== "new") {
    const live = await one(env, `SELECT id, title, agreed_total FROM bookings WHERE client_id=? AND status!='cancelled' ORDER BY created_at LIMIT 1`, client.id);
    if (live) {
      if (mode !== "update") throw Object.assign(new Error(`${client.name || "This couple"} is already booked. Update that booking with this quotation?`), { code: "already_booked", status: 409 });
      const r = await updateBookingFromQuote(env, live.id, q.id);
      return { booking_id: live.id, updated: true, total: r.total };
    }
  }
  const today = istParts().ymd, bookingId = uid();
  const eventDate = isoDate(q.event_date);
  const evLines = lines.filter((l) => l.key !== "albums");
  const wedIdx = Math.max(0, evLines.findIndex((l) => l.key === "wedding"));
  const total = int(q.total);
  const st = [];
  st.push(env.DB.prepare(`INSERT INTO bookings (id, client_id, title, event_type, status, booked_on, final_quote_id, agreed_total, discount_total, created_at, updated_at)
      VALUES (?, ?, ?, 'Wedding', 'booked', ?, ?, ?, ?, ?, ?)`).bind(bookingId, client.id, text(title || client.name + " · Wedding", 160), today, q.id, total, int(q.discount_amount), nowText(), nowText()));
  const evIds = evLines.map(() => uid());
  evLines.forEach((l, i) => st.push(env.DB.prepare(`INSERT INTO booking_events (id, booking_id, event_key, title, event_date, city, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?)`)
    .bind(evIds[i], bookingId, l.key || "", text(l.name, 160), i === wedIdx ? eventDate : null, client.city || "", i)));
  st.push(env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, '1', datetime('now')) ON CONFLICT(key) DO NOTHING`).bind("costs_init:" + bookingId));
  DEFAULT_COSTS.forEach(([k, label]) => st.push(env.DB.prepare(`INSERT INTO booking_costs (id, booking_id, component, label, planned_amount) VALUES (?, ?, ?, ?, 0)`).bind(uid(), bookingId, k, label)));
  /* Payment stages = the quotation's term sheet (what the couple was sent), so the booking shows the same terms. */
  const sched = cleanSchedule(payload.schedule) || standardForLines(lines), amts = splitByPct(sched.map((x) => x.pct), total);
  sched.forEach((x, i) => { const due = i === 0 ? today : /all events/i.test(x.label) ? eventDate : null;
    st.push(env.DB.prepare(`INSERT INTO payment_milestones (id, booking_id, label, due_date, amount, sort_order, terms) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(uid(), bookingId, x.label, due, amts[i], i, x.terms || null)); });
  lines.forEach((l) => { const evId = evLines.indexOf(l) >= 0 ? evIds[evLines.indexOf(l)] : null; deliverablesForLine(l).forEach(([kind, label]) => st.push(env.DB.prepare(`INSERT INTO deliverables (id, booking_id, kind, title, status, event_id, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)`).bind(uid(), bookingId, kind, label, evId, nowText()))); });
  st.push(env.DB.prepare(`UPDATE crm_quotes SET booking_id=?, client_id=?, status='accepted', updated_at=? WHERE id=?`).bind(bookingId, client.id, nowText(), q.id));
  st.push(env.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE client_id=? AND id!=? AND status IN ('draft','sent')`).bind(nowText(), client.id, q.id));
  if (client.source_session_id) {
    st.push(env.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(client.source_session_id));
    st.push(env.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, next_follow_up=NULL, next_contact_date=NULL, updated_at=? WHERE session_id=?`).bind(total, client.id, nowText(), client.source_session_id));
  }
  await env.DB.batch(st);
  await audit(env, "create_booking", "booking", bookingId, { total });
  return { booking_id: bookingId };
}

/* Update a booking from a revised quotation: total, discount and events follow the quotation; payments, invoices,
   screenshots, costs and notes stay. Events no longer in the quotation are marked cancelled (kept, not deleted).
   If the quotation had been booked by mistake as a separate booking with no money on it, that duplicate is removed. */
async function updateBookingFromQuote(env, bookingId, quoteId) {
  const b = await one(env, `SELECT * FROM bookings WHERE id=?`, bookingId);
  if (!b) throw Object.assign(new Error("booking_not_found"), { code: "booking_not_found", status: 404 });
  const q = await getQuote(env, quoteId);
  if (!q) throw Object.assign(new Error("quote_not_found"), { code: "quote_not_found", status: 404 });
  if (q.client_id && q.client_id !== b.client_id) throw Object.assign(new Error("This quotation belongs to a different couple."), { code: "other_client", status: 400 });
  const dup = q.booking_id && q.booking_id !== bookingId ? q.booking_id : null;
  if (dup) {
    const [p, i] = await Promise.all([one(env, `SELECT COUNT(*) AS n FROM payments WHERE booking_id=?`, dup), one(env, `SELECT COUNT(*) AS n FROM invoices WHERE booking_id=?`, dup)]);
    if ((p?.n || 0) + (i?.n || 0) > 0) throw Object.assign(new Error("The other booking already has payments or invoices. Move them first."), { code: "duplicate_has_money", status: 409 });
  }
  const client = await one(env, `SELECT * FROM clients WHERE id=?`, b.client_id);
  const lines = q.lines || [], total = int(q.total), eventDate = isoDate(q.event_date);
  const stages = (q.schedule || []).map((x) => ({ label: x.label, terms: x.terms || null, pct: +x.pct || 0 }));
  const sched = stages.length && pctTotalOk(stages) ? stages : standardForLines(lines);
  const evs = await all(env, `SELECT id, event_key, title, status FROM booking_events WHERE booking_id=?`, bookingId);
  const evLines = lines.filter((l) => l.key !== "albums");
  const wedIdx = Math.max(0, evLines.findIndex((l) => l.key === "wedding"));
  const same = (e, l) => (l.key && e.event_key === l.key) || String(e.title || "").toLowerCase() === String(l.name || "").toLowerCase();
  const st = [], used = new Set(); let order = evs.length;
  evLines.forEach((l, i) => {
    const e = evs.find((x) => !used.has(x.id) && same(x, l));
    if (e) { used.add(e.id); st.push(env.DB.prepare(`UPDATE booking_events SET title=?, status=CASE WHEN status='cancelled' THEN 'planned' ELSE status END WHERE id=?`).bind(text(l.name, 160), e.id));
      if (i === wedIdx && eventDate) st.push(env.DB.prepare(`UPDATE booking_events SET event_date=COALESCE(event_date, ?) WHERE id=?`).bind(eventDate, e.id)); }
    else st.push(env.DB.prepare(`INSERT INTO booking_events (id, booking_id, event_key, title, event_date, city, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?)`).bind(uid(), bookingId, l.key || "", text(l.name, 160), i === wedIdx ? eventDate : null, client?.city || "", order++));
  });
  evs.filter((e) => !used.has(e.id) && e.status !== "cancelled").forEach((e) => st.push(env.DB.prepare(`UPDATE booking_events SET status='cancelled' WHERE id=?`).bind(e.id)));
  if (dup) {
    ["booking_events", "booking_costs", "payment_milestones", "deliverables"].forEach((t) => st.push(env.DB.prepare(`DELETE FROM ${t} WHERE booking_id=?`).bind(dup)));
    st.push(env.DB.prepare(`UPDATE crm_quotes SET booking_id=?, status=CASE WHEN status='accepted' THEN 'superseded' ELSE status END, updated_at=? WHERE booking_id=? AND id!=?`).bind(bookingId, nowText(), dup, q.id));
    st.push(env.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='booking' AND entity_id=?`).bind(dup), env.DB.prepare(`DELETE FROM bookings WHERE id=?`).bind(dup));
  }
  st.push(env.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE booking_id=? AND status='accepted' AND id!=?`).bind(nowText(), bookingId, q.id));
  st.push(env.DB.prepare(`UPDATE crm_quotes SET booking_id=?, client_id=?, status='accepted', updated_at=? WHERE id=?`).bind(bookingId, b.client_id, nowText(), q.id));
  st.push(env.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE client_id=? AND id!=? AND booking_id IS NULL AND status IN ('draft','sent')`).bind(nowText(), b.client_id, q.id));
  st.push(env.DB.prepare(`UPDATE bookings SET final_quote_id=?, agreed_total=?, discount_total=?, updated_at=? WHERE id=?`).bind(q.id, total, int(q.discount_amount), nowText(), bookingId));
  if (client?.source_session_id) st.push(env.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, next_follow_up=NULL, next_contact_date=NULL, updated_at=? WHERE session_id=?`).bind(total, b.client_id, nowText(), client.source_session_id));
  /* Invoices already made show the new total and balance (what was received on each stays). */
  const disc = int(q.discount_amount);
  st.push(env.DB.prepare(`UPDATE invoices SET total_amount=?, discount_amount=?, amount_due=MAX(0, ? - paid_amount), updated_at=? WHERE booking_id=? AND status!='void'`).bind(total + disc, disc, total, nowText(), bookingId));
  await env.DB.batch(st);
  await scheduleToBooking(env, bookingId, sched, total);
  /* Costs start again from zero for the new quotation (you fill them in again). Only money you already paid a vendor is kept. */
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM booking_costs WHERE booking_id=? AND component='other' AND COALESCE(paid_amount,0)=0`).bind(bookingId),
    env.DB.prepare(`UPDATE booking_costs SET planned_amount=0, actual_amount=NULL, notes=NULL WHERE booking_id=? AND COALESCE(paid_amount,0)=0`).bind(bookingId)]);
  /* Deliverables of events that were dropped (and albums, if the quotation has none now) go too, but only ones not started:
     anything you already worked on (status changed, link, notes, delivered) stays. */
  const fresh = `status='pending' AND link_url IS NULL AND delivered_on IS NULL AND (notes IS NULL OR notes='')`;
  await run(env, `DELETE FROM deliverables WHERE booking_id=? AND ${fresh} AND event_id IN (SELECT id FROM booking_events WHERE booking_id=? AND status='cancelled')`, bookingId, bookingId);
  if (!lines.some((l) => l.key === "albums")) await run(env, `DELETE FROM deliverables WHERE booking_id=? AND ${fresh} AND event_id IS NULL AND (kind='album' OR lower(title) LIKE '%album%')`, bookingId);
  await ensureDeliverables(env, bookingId);
  await audit(env, "update_booking_from_quote", "booking", bookingId, { quote_id: q.id, total, removed_duplicate: dup || undefined });
  return { booking_id: bookingId, total, removed_duplicate: dup };
}

/* When the agreed amount changes (negotiation), the final milestone absorbs the difference. */
/* After one stage is edited or added, the other stages adjust so the schedule always adds up to the agreed total. */
async function rebalanceAround(env, bookingId, total, editedId) {
  const ms = await all(env, `SELECT id, amount, label FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, bookingId);
  const idx = ms.findIndex((m) => m.id === editedId); if (idx < 0 || ms.length < 2) return;
  const a = ms.map((m) => m.amount); const diff = total - a.reduce((x, y) => x + y, 0); if (!diff) return;
  /* The Final stage takes the difference (more or less), so the stages always add up to the total, in ₹ and in %.
     If the Final stage can't go that low, the later stages share it as before. */
  let fin = -1; for (let i = ms.length - 1; i >= 0; i--) if (isFinalStage(ms[i].label)) { fin = i; break; } if (fin < 0) fin = ms.length - 1;
  if (fin === idx) return;   /* you edited the Final stage itself: nothing else moves; the screen shows the stages don't match the total */
  if (a[fin] + diff >= 0) { a[fin] += diff; await env.DB.batch(ms.map((m, i) => env.DB.prepare(`UPDATE payment_milestones SET amount=? WHERE id=?`).bind(a[i], m.id))); return; }
  const later = a.map((_, i) => i).filter((i) => i > idx), earlier = a.map((_, i) => i).filter((i) => i < idx).reverse();
  if (diff > 0) {
    if (later.length) { const w = later.reduce((x, i) => x + a[i], 0); let left = diff; later.forEach((i, k) => { const add = k === later.length - 1 ? left : Math.floor(diff * (w ? a[i] / w : 1 / later.length)); a[i] += add; left -= add; }); }
    else a[earlier[0]] += diff;
  } else {
    let need = -diff; for (const i of [...later.reverse(), ...earlier]) { const t = Math.min(a[i], need); a[i] -= t; need -= t; if (!need) break; }
  }
  await env.DB.batch(ms.map((m, i) => env.DB.prepare(`UPDATE payment_milestones SET amount=? WHERE id=?`).bind(a[i], m.id)));
}

async function rebalanceMilestones(env, bookingId, total) {
  const ms = await all(env, `SELECT id, amount FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date`, bookingId);
  if (!ms.length) return;
  const sum = ms.reduce((s, m) => s + m.amount, 0);
  if (sum === total) return;
  /* Keep each stage's share of the total (so 10/15/55/15/5 stays 10/15/55/15/5); the last stage absorbs rounding. */
  let amounts;
  if (sum > 0) { amounts = ms.map((m) => Math.round(m.amount * total / sum)); }
  else { amounts = ms.map(() => 0); }
  amounts[amounts.length - 1] += total - amounts.reduce((a, x) => a + x, 0);
  if (amounts[amounts.length - 1] < 0) { amounts = ms.map(() => 0); amounts[amounts.length - 1] = total; }
  await env.DB.batch(ms.map((m, i) => env.DB.prepare(`UPDATE payment_milestones SET amount=? WHERE id=?`).bind(amounts[i], m.id)));
}

/* ---------- One wedding date, kept the same everywhere ----------
   The booking's main event (the Wedding, else the event on the quotation's date, else the first event) and the
   final quotation's event date are the same date. Changing either one moves the other, and payment stages that
   were due on the old date (or two weeks before it) move with it. */
const isWedding = (e) => String(e.event_key || "") === "wedding" || (/wedding/i.test(e.title || "") && !/pre[\s-]?wedding/i.test(e.title || ""));
async function mainEvent(env, bookingId, quoteDate) {
  const evs = await all(env, `SELECT id, event_key, title, event_date, status FROM booking_events WHERE booking_id=? AND status!='cancelled' ORDER BY sort_order, rowid`, bookingId);
  return evs.find(isWedding) || (quoteDate && evs.find((e) => e.event_date === quoteDate)) || evs[0] || null;
}
async function shiftMilestones(env, bookingId, oldDate, newDate) {
  if (!oldDate || !newDate || oldDate === newDate) return;
  await run(env, `UPDATE payment_milestones SET due_date=? WHERE booking_id=? AND due_date=?`, newDate, bookingId, oldDate);
  await run(env, `UPDATE payment_milestones SET due_date=? WHERE booking_id=? AND due_date=?`, addDays(newDate, -14), bookingId, addDays(oldDate, -14));
}
/* The final quotation's date changed (or was saved): put the booking's main event on it. */
async function dateFromQuote(env, bookingId, oldDate, newDate) {
  if (!newDate) return;
  const ev = await mainEvent(env, bookingId, oldDate);
  const evOld = ev ? ev.event_date : null;
  if (ev && evOld !== newDate) await run(env, `UPDATE booking_events SET event_date=? WHERE id=?`, newDate, ev.id);
  await shiftMilestones(env, bookingId, oldDate || evOld, newDate);
  if (evOld && evOld !== oldDate) await shiftMilestones(env, bookingId, evOld, newDate);
}
/* The main event's date was edited on the timeline: the final quotation follows. */
async function dateFromEvent(env, bookingId, eventId, oldDate, newDate) {
  const b = await one(env, `SELECT final_quote_id FROM bookings WHERE id=?`, bookingId);
  const fq = b && b.final_quote_id ? await one(env, `SELECT id, event_date FROM crm_quotes WHERE id=?`, b.final_quote_id) : null;
  const ev = await mainEvent(env, bookingId, fq ? fq.event_date : oldDate);
  if (!ev || ev.id !== eventId) return;
  if (fq && newDate && fq.event_date !== newDate) await run(env, `UPDATE crm_quotes SET event_date=?, updated_at=? WHERE id=?`, newDate, nowText(), fq.id);
  await shiftMilestones(env, bookingId, oldDate || (fq && fq.event_date), newDate);
}
/* ---------- One lead per couple: merge two leads, or take a quote out into its own lead ---------- */
const RANK = { "Booked": 6, "Negotiation": 5, "Follow-up": 4, "Contacted": 3, "New": 2, "Not Interested": 1, "Lost": 1 };
const dLabel = () => { const t = istParts().ymd; return `${+t.slice(8, 10)} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+t.slice(5, 7) - 1]}`; };
async function mergeLeads(env, from, into) {
  if (!from || !into || from === into) return fail(400, "bad_merge", "Pick two different leads to merge.");
  const F = await one(env, `SELECT * FROM quote_sessions WHERE session_id=?`, from), T = await one(env, `SELECT * FROM quote_sessions WHERE session_id=?`, into);
  if (!F || !T) return fail(404, "lead_not_found");
  const lf = await one(env, `SELECT * FROM lead_crm WHERE session_id=?`, from), lt = await one(env, `SELECT * FROM lead_crm WHERE session_id=?`, into);
  const newer = String(F.last_activity_at) > String(T.last_activity_at) ? F : T;   /* the lead shows the latest contact details */
  /* Keep a copy of both leads as they were, so "Not the same couple – separate" can bring each one back exactly (status, notes, follow-ups …). */
  const snap = { from, into, at: nowText(), F, T, lf: lf || null, lt: lt || null,
    fQuotes: (await all(env, `SELECT id FROM quotes WHERE session_id=?`, from)).map((r) => r.id),
    tQuotes: (await all(env, `SELECT id FROM quotes WHERE session_id=?`, into)).map((r) => r.id),
    fCrm: (await all(env, `SELECT id FROM crm_quotes WHERE session_id=?`, from)).map((r) => r.id),
    fClients: (await all(env, `SELECT id FROM clients WHERE source_session_id=?`, from)).map((r) => r.id) };
  const ids = [...new Set([...parse(T.quote_ids_json, []), ...parse(F.quote_ids_json, [])])];
  const note = `${dLabel()}: Merged with the lead from ${F.customer_name || "another browser"} (${F.customer_phone || F.customer_email || "same couple"})`;
  const st = [
    env.DB.prepare(`UPDATE quote_sessions SET customer_name=?, customer_phone=?, customer_email=?, event_location=?, first_seen_at=?, last_activity_at=?,
        quote_count=quote_count+?, build_count=build_count+?, download_count=download_count+?, inactivity_count=inactivity_count+?, quote_ids_json=?, updated_at=? WHERE session_id=?`)
      .bind(newer.customer_name, newer.customer_phone, newer.customer_email || null, newer.event_location,
        String(F.first_seen_at) < String(T.first_seen_at) ? F.first_seen_at : T.first_seen_at, newer.last_activity_at,
        F.quote_count || 0, F.build_count || 0, F.download_count || 0, F.inactivity_count || 0, JSON.stringify(ids), nowText(), into),
    env.DB.prepare(`UPDATE quotes SET session_id=? WHERE session_id=?`).bind(into, from),
    env.DB.prepare(`UPDATE quote_session_events SET session_id=? WHERE session_id=?`).bind(into, from),
    env.DB.prepare(`UPDATE crm_quotes SET session_id=? WHERE session_id=?`).bind(into, from),
    env.DB.prepare(`UPDATE clients SET source_session_id=? WHERE source_session_id=?`).bind(into, from),
  ];
  const notes = [note, lt?.follow_up_notes, lf?.follow_up_notes].filter((x) => x && String(x).trim()).join("\n");
  if (lt) {
    const best = lf && (RANK[lf.lead_status] || 0) > (RANK[lt.lead_status] || 0) ? lf.lead_status : lt.lead_status;
    st.push(env.DB.prepare(`UPDATE lead_crm SET lead_status=?, follow_up_notes=?, follow_up_count=COALESCE(follow_up_count,0)+?,
        next_follow_up=COALESCE(next_follow_up, ?), last_contacted_date=COALESCE(last_contacted_date, ?), booking_value=COALESCE(booking_value, ?),
        client_id=COALESCE(client_id, ?), lost_reason=CASE WHEN ? IN ('Lost','Not Interested') THEN COALESCE(lost_reason, ?) ELSE NULL END, updated_at=? WHERE session_id=?`)
      .bind(best, notes, lf?.follow_up_count || 0, lf?.next_follow_up || null, lf?.last_contacted_date || null, lf?.booking_value ?? null, lf?.client_id || null, best, lf?.lost_reason || null, nowText(), into));
  } else {
    st.push(env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes, updated_at) VALUES (?, ?, ?, ?)`).bind(into, lf?.lead_status || "New", notes, nowText()));
    if (lf) st.push(env.DB.prepare(`UPDATE lead_crm SET next_follow_up=?, last_contacted_date=?, follow_up_count=?, booking_value=?, client_id=?, lost_reason=? WHERE session_id=?`)
      .bind(lf.next_follow_up, lf.last_contacted_date, lf.follow_up_count || 0, lf.booking_value, lf.client_id, lf.lost_reason, into));
  }
  /* keep the optional columns (interest, source) when the target has none */
  st.push(env.DB.prepare(`DELETE FROM lead_crm WHERE session_id=?`).bind(from), env.DB.prepare(`DELETE FROM quote_sessions WHERE session_id=?`).bind(from));
  st.push(env.DB.prepare(`INSERT INTO crm_notes (id, entity_type, entity_id, body) VALUES (?, 'lead_merge', ?, ?)`).bind(uid(), into, JSON.stringify(snap)));
  await env.DB.batch(st);
  const after = await one(env, `SELECT * FROM lead_crm WHERE session_id=?`, into);
  await run(env, `UPDATE crm_notes SET body=? WHERE entity_type='lead_merge' AND entity_id=? AND body=?`, JSON.stringify({ ...snap, merged: after }), into, JSON.stringify(snap));
  if (lf) { try { await run(env, `UPDATE lead_crm SET interest=COALESCE(interest, ?), interest_note=COALESCE(interest_note, ?) WHERE session_id=?`, lf.interest || null, lf.interest_note || null, into); } catch {}
    try { await run(env, `UPDATE lead_crm SET lead_source=CASE WHEN lead_source IS NULL OR lead_source='Website' THEN COALESCE(?, lead_source) ELSE lead_source END WHERE session_id=?`, lf.lead_source || null, into); } catch {} }
  await audit(env, "merge_leads", "lead", into, { from });
  return ok({ session_id: into });
}
/* Undo a merge: each lead comes back as it was before (its own quotes, status, notes, follow-ups, CRM quotations, booking).
   Anything you changed on the merged lead afterwards stays with the lead that was merged into. */
async function unmergeLead(env, noteId, s) {
  const { from, into, F, T, lf, lt, merged } = s;
  const fQ = s.fQuotes || [], tQ = s.tQuotes || [];
  const inQ = (ids) => ids.length ? ids.map(() => "?").join(",") : "''";
  const cur = await one(env, `SELECT * FROM lead_crm WHERE session_id=?`, into);
  const st = [];
  const fLast = (await one(env, `SELECT MAX(COALESCE(last_activity_at, updated_at)) AS m FROM quotes WHERE id IN (${inQ(fQ)})`, ...fQ))?.m;
  st.push(env.DB.prepare(`INSERT OR REPLACE INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location, first_seen_at, last_activity_at, quote_count, build_count, download_count, inactivity_count, quote_ids_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(from, F.customer_name, F.customer_phone, F.customer_email || null, F.event_location, F.first_seen_at,
      fLast && String(fLast) > String(F.last_activity_at) ? fLast : F.last_activity_at, F.quote_count || 1, F.build_count || 0, F.download_count || 0, F.inactivity_count || 0, F.quote_ids_json || "[]", F.created_at || nowText(), nowText()));
  if (fQ.length) {
    st.push(env.DB.prepare(`UPDATE quotes SET session_id=? WHERE session_id=? AND id IN (${inQ(fQ)})`).bind(from, into, ...fQ));
    st.push(env.DB.prepare(`UPDATE quote_session_events SET session_id=? WHERE session_id=? AND quote_id IN (${inQ(fQ)})`).bind(from, into, ...fQ));
  }
  if ((s.fCrm || []).length) st.push(env.DB.prepare(`UPDATE crm_quotes SET session_id=? WHERE id IN (${inQ(s.fCrm)})`).bind(from, ...s.fCrm));
  if ((s.fClients || []).length) st.push(env.DB.prepare(`UPDATE clients SET source_session_id=? WHERE id IN (${inQ(s.fClients)})`).bind(from, ...s.fClients));
  const back = `${dLabel()}: Separated again from ${T.customer_name || "the other"}'s lead (was merged by mistake)`;
  if (lf) {
    const cols = Object.keys(lf).filter((k) => k !== "session_id");
    st.push(env.DB.prepare(`INSERT OR REPLACE INTO lead_crm (session_id, ${cols.join(",")}) VALUES (?, ${cols.map(() => "?").join(",")})`).bind(from, ...cols.map((k) => k === "follow_up_notes" ? [back, lf.follow_up_notes].filter(Boolean).join("\n") : k === "updated_at" ? nowText() : lf[k])));
  } else st.push(env.DB.prepare(`INSERT OR REPLACE INTO lead_crm (session_id, lead_status, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?)`).bind(from, back, nowText()));
  /* the lead that stays: take out what the merge added, keep what you changed since */
  if (cur) {
    const m = merged || {}, same = (k) => String(cur[k] ?? "") === String(m[k] ?? "");
    const was = (k) => (lt ? lt[k] ?? null : null);
    let notes = String(cur.follow_up_notes || "");
    for (const line of String(m.follow_up_notes || "").split("\n").filter((l) => /^\d+ \w+: Merged with the lead from /.test(l))) notes = notes.replace(line + "\n", "").replace(line, "");
    if (lf && lf.follow_up_notes) notes = notes.replace("\n" + lf.follow_up_notes, "").replace(lf.follow_up_notes, "");
    const set = { follow_up_notes: notes.trim() || null, follow_up_count: Math.max(0, (+cur.follow_up_count || 0) - (+lf?.follow_up_count || 0)) };
    for (const k of ["lead_status", "next_follow_up", "last_contacted_date", "booking_value", "client_id", "lost_reason", "interest", "interest_note", "lead_source"])
      if (k in cur && same(k) && String(m[k] ?? "") !== String(was(k) ?? "")) set[k] = k === "lead_status" ? (was(k) || "New") : was(k);
    const ks = Object.keys(set);
    st.push(env.DB.prepare(`UPDATE lead_crm SET ${ks.map((k) => k + "=?").join(",")}, updated_at=? WHERE session_id=?`).bind(...ks.map((k) => set[k]), nowText(), into));
  }
  const keepIds = parse((await one(env, `SELECT quote_ids_json FROM quote_sessions WHERE session_id=?`, into))?.quote_ids_json, []).filter((x) => !fQ.includes(x));
  st.push(env.DB.prepare(`UPDATE quote_sessions SET quote_ids_json=?, quote_count=MAX(quote_count-?,1), build_count=MAX(build_count-?,0), download_count=MAX(download_count-?,0), inactivity_count=MAX(inactivity_count-?,0), first_seen_at=?, updated_at=? WHERE session_id=?`)
    .bind(JSON.stringify(keepIds), F.quote_count || 0, F.build_count || 0, F.download_count || 0, F.inactivity_count || 0, T.first_seen_at, nowText(), into));
  st.push(env.DB.prepare(`DELETE FROM crm_notes WHERE id=?`).bind(noteId));
  await env.DB.batch(st);
  /* the staying lead shows its own latest contact details again */
  const lq = await one(env, `SELECT customer_name, customer_phone, customer_email, event_location FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`, into);
  if (lq) await run(env, `UPDATE quote_sessions SET customer_name=?, customer_phone=?, customer_email=?, event_location=? WHERE session_id=?`, lq.customer_name, lq.customer_phone, lq.customer_email || null, lq.event_location, into);
  await audit(env, "unmerge_leads", "lead", from, { into });
  return from;
}
async function separateQuote(env, sid, quoteId) {
  const q = await one(env, `SELECT * FROM quotes WHERE id=? AND session_id=?`, quoteId, sid);
  if (!q) return fail(404, "quote_not_found");
  /* This version came in through a merge you did: undo that merge, so both leads come back with their own data. */
  const snaps = (await all(env, `SELECT id, body FROM crm_notes WHERE entity_type='lead_merge' AND entity_id=? ORDER BY created_at DESC, rowid DESC`, sid)).map((r) => ({ id: r.id, s: parse(r.body, {}) }));
  const hit = snaps.find((x) => (x.s.fQuotes || []).includes(quoteId) || (x.s.tQuotes || []).includes(quoteId));
  if (hit) {
    const from = await unmergeLead(env, hit.id, hit.s);
    return ok({ session_id: (hit.s.fQuotes || []).includes(quoteId) ? from : sid, unmerged: true, other: (hit.s.fQuotes || []).includes(quoteId) ? sid : from });
  }
  const others = await all(env, `SELECT id, customer_name, customer_phone, customer_email, event_location FROM quotes WHERE session_id=? AND id<>? ORDER BY updated_at DESC`, sid, quoteId);
  if (!others.length) return fail(400, "only_quote", "This is the lead's only quotation, so there is nothing to separate.");
  const S = await one(env, `SELECT * FROM quote_sessions WHERE session_id=?`, sid);
  const ev = await one(env, `SELECT COUNT(*) AS b, SUM(event_type='download') AS d FROM quote_session_events WHERE session_id=? AND quote_id=?`, sid, quoteId);
  const nsid = "SES-" + crypto.randomUUID(), latest = others[0];
  const keep = parse(S?.quote_ids_json, []).filter((x) => x !== quoteId);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location, first_seen_at, last_activity_at, quote_count, build_count, download_count, quote_ids_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`).bind(nsid, q.customer_name, q.customer_phone, q.customer_email || null, q.event_location, q.created_at, q.last_activity_at || q.updated_at, ev?.b || 1, ev?.d || 0, JSON.stringify([quoteId]), nowText(), nowText()),
    env.DB.prepare(`UPDATE quotes SET session_id=? WHERE id=?`).bind(nsid, quoteId),
    env.DB.prepare(`UPDATE quote_session_events SET session_id=? WHERE session_id=? AND quote_id=?`).bind(nsid, sid, quoteId),
    env.DB.prepare(`UPDATE quote_sessions SET customer_name=?, customer_phone=?, customer_email=?, event_location=?, quote_count=MAX(quote_count-1,1), quote_ids_json=?, updated_at=? WHERE session_id=?`)
      .bind(latest.customer_name, latest.customer_phone, latest.customer_email || null, latest.event_location, JSON.stringify(keep), nowText(), sid),
    env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?)`).bind(nsid, `${dLabel()}: Separated from ${S?.customer_name || "another"}'s lead (not the same couple)`, nowText()),
  ]);
  await audit(env, "separate_quote", "lead", nsid, { from: sid, quote: quoteId });
  return ok({ session_id: nsid });
}

/* ---------- Term sheet on the quotation ----------
   A quotation carries its payment schedule (stage, % and wording). Until you change it, it is the standard schedule for its events.
   Once the couple is booked, the booking's payment stages ARE the schedule: editing either one changes the other. */
function standardForLines(lines) {
  const evs = (lines || []).filter((l) => l.key !== "albums").map((l) => ({ title: l.name, event_key: l.key || "" }));
  const albums = (lines || []).some((l) => l.key === "albums" || /album/i.test(l.name || ""));
  if (!detectCase(evs).wed) return [{ label: STAGES.advance.label, terms: STAGES.advance.terms, pct: 50 },
    { label: "Final Payment Before Delivery", terms: "The final {amount} ({pct} of the total) is payable before the final deliverables are handed over.", pct: 50 }];
  return standardStages({ events: evs, deliverables: albums ? [{ kind: "album" }] : [], bookedOn: null }).map((x) => ({ label: x.label, terms: x.terms, pct: x.pct }));
}
const pctOf = (amount, total) => (total ? Math.round(amount / total * 10000) / 100 : 0);
function cleanSchedule(arr) {
  if (!Array.isArray(arr)) return null;
  const out = arr.slice(0, 24).map((x) => ({ label: text(x.label, 160), terms: text(x.terms, 500) || null, pct: Math.max(0, Math.min(100, Math.round((+x.pct || 0) * 100) / 100)) })).filter((x) => x.label);
  return out.length ? out : null;
}
const pctTotalOk = (st) => Math.abs(st.reduce((a, x) => a + x.pct, 0) - 100) < 0.05;
/* The schedule shown on a quotation, with amounts for its total. */
async function quoteSchedule(env, q) {
  const final = q.booking_id ? await one(env, `SELECT final_quote_id FROM bookings WHERE id=?`, q.booking_id) : null;
  if (final && final.final_quote_id === q.id) {
    const ms = await all(env, `SELECT label, terms, amount, due_date FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, q.booking_id);
    if (ms.length) return { stages: ms.map((m) => ({ label: m.label, terms: m.terms, pct: pctOf(m.amount, q.total), amount: m.amount })), custom: true, from_booking: true };
  }
  const custom = cleanSchedule(q.schedule);
  const st = custom || standardForLines(q.lines);
  const amounts = splitByPct(st.map((x) => x.pct), q.total);
  return { stages: st.map((x, i) => ({ ...x, amount: amounts[i] })), custom: !!custom, from_booking: false };
}
/* Booked: make the booking's payment stages match this schedule (same stages keep their id, due date and payments). */
async function scheduleToBooking(env, bookingId, stages, total) {
  const ms = await all(env, `SELECT id, label, terms, amount FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, bookingId);
  const amounts = splitByPct(stages.map((x) => x.pct), total);
  const same = ms.length === stages.length && ms.every((m, i) => m.label === stages[i].label && (m.terms || null) === (stages[i].terms || null) && m.amount === amounts[i]);
  if (same) return;
  const st = [];
  stages.forEach((x, i) => { const m = ms[i];
    st.push(m ? env.DB.prepare(`UPDATE payment_milestones SET label=?, terms=?, amount=?, sort_order=? WHERE id=?`).bind(x.label, x.terms, amounts[i], i, m.id)
      : env.DB.prepare(`INSERT INTO payment_milestones (id, booking_id, label, due_date, amount, sort_order, terms) VALUES (?, ?, ?, NULL, ?, ?, ?)`).bind(uid(), bookingId, x.label, amounts[i], i, x.terms)); });
  ms.slice(stages.length).forEach((m) => st.push(env.DB.prepare(`UPDATE payments SET milestone_id=NULL WHERE milestone_id=?`).bind(m.id), env.DB.prepare(`DELETE FROM payment_milestones WHERE id=?`).bind(m.id)));
  await env.DB.batch(st);
}

/* The agreed amount changed: the lead shows the same booking value. */
async function leadValueFromBooking(env, bookingId, total) {
  await run(env, `UPDATE lead_crm SET booking_value=?, updated_at=? WHERE session_id=(SELECT c.source_session_id FROM bookings b JOIN clients c ON c.id=b.client_id WHERE b.id=?)`, total, nowText(), bookingId);
}

/* ------------------------------------------------------------------ */
/* Clients & quotations                                                */
/* ------------------------------------------------------------------ */
async function ensureClientForSession(env, sessionId) {
  let client = await one(env, `SELECT * FROM clients WHERE source_session_id=?`, sessionId);
  if (client) return client;
  const s = await one(env, `SELECT session_id, customer_name, customer_phone, customer_email, event_location FROM quote_sessions WHERE session_id=?`, sessionId);
  if (!s) return null;
  const id = uid(), lc = await one(env, `SELECT main_phone, main_email FROM lead_crm WHERE session_id=?`, sessionId).catch(() => null);   /* main number / email if chosen */
  await run(env, `INSERT INTO clients (id, name, phone, email, city, source_session_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id, s.customer_name || "Unnamed", lc?.main_phone || s.customer_phone || "", lc?.main_email || s.customer_email || null, s.event_location || "", sessionId, nowText(), nowText());
  return one(env, `SELECT * FROM clients WHERE id=?`, id);
}

async function createQuote(env, body) {
  const sessionId = text(body.session_id, 80);
  let client = null;
  if (body.client_id) client = await one(env, `SELECT * FROM clients WHERE id=?`, body.client_id);
  else if (sessionId) client = await ensureClientForSession(env, sessionId);
  if (!client) return fail(404, "client_not_found");
  const count = await one(env, `SELECT COUNT(*) AS c FROM crm_quotes WHERE client_id=?`, client.id);
  let lines = [], terms = [], installments = null, eventDate = null, sourceId = null, schedule = null;
  const src = client.source_session_id ? await one(env, `SELECT id, event_date, quote_json, updated_at FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`, client.source_session_id) : null;
  /* "Quotation" from a lead: continue from your latest CRM version, not the couple's first website quote.
     - an unsent CRM draft is simply reopened (no pile of copies);
     - a version you already sent is copied into a new draft (lines, discount and all), so the next one starts from it;
     - if the couple rebuilt their quote on the website after your latest version, their new website quote is used instead. */
  let discount = { type: "none", value: 0, reason: null };
  if (!body.copy_from && !(Array.isArray(body.lines) && body.lines.length)) {
    const latest = await one(env, `SELECT * FROM crm_quotes WHERE client_id=? AND status IN ('draft','sent','accepted') ORDER BY version DESC, created_at DESC LIMIT 1`, client.id);
    const websiteNewer = latest && src && String(src.updated_at || "") > String(latest.sent_at || latest.updated_at || "");
    if (latest && !websiteNewer) {
      if (latest.status === "draft" && !latest.sent_at) return ok({ id: latest.id, client_id: client.id, reopened: true });
      body = { ...body, copy_from: latest.id };
    }
  }
  if (body.copy_from) {
    const prev = await one(env, `SELECT * FROM crm_quotes WHERE id=?`, body.copy_from);
    if (prev) { const p = parse(prev.lines_json, {}); lines = p.lines || []; terms = p.terms || []; installments = p.installments ?? null; schedule = cleanSchedule(p.schedule); eventDate = prev.event_date; sourceId = prev.source_quote_id;
      discount = { type: prev.discount_type || "none", value: int(prev.discount_value), reason: prev.discount_reason || null }; }
  } else if (src) {
    const q = parse(src.quote_json, {});
    lines = (q.lines || []).map((l) => ({ key: l.key || "", name: l.name, services: l.services || [], amount: int(l.amount) }));
    terms = q.terms || []; installments = q.installments ?? null; eventDate = isoDate(src.event_date); sourceId = src.id;
  }
  if (Array.isArray(body.lines) && body.lines.length) lines = body.lines.map((l) => ({ key: text(l.key, 40), name: text(l.name, 160), services: (l.services || []).map((s) => text(s, 200)).slice(0, 30), amount: int(l.amount) }));
  if (!lines.length) return fail(400, "no_lines", "This lead has no quotation lines yet.");
  { const auto = termsFor(lines, installments); terms = auto.terms; installments = auto.installments; }
  const price = priceQuote(lines, discount.type, discount.value), id = uid();
  await run(env, `INSERT INTO crm_quotes (id, client_id, session_id, source_quote_id, version, status, event_date, lines_json, subtotal, discount_type, discount_value, discount_amount, discount_reason, total, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, client.id, client.source_session_id || null, sourceId, (count?.c || 0) + 1, eventDate, JSON.stringify({ lines, terms, installments, ...(schedule ? { schedule } : {}) }), price.subtotal, price.discount_type, price.discount_value, price.discount_amount, discount.reason, price.total, ...(() => { const t = nowText(); return [t, t]; })()   /* same moment: an untouched copy is spotted by updated_at = created_at */);
  return ok({ id, client_id: client.id });
}

async function getQuote(env, id) {
  const q = await one(env, `SELECT * FROM crm_quotes WHERE id=?`, id);
  if (!q) return null;
  const p = parse(q.lines_json, {});
  const client = q.client_id ? await one(env, `SELECT * FROM clients WHERE id=?`, q.client_id) : null;
  const out = { ...q, lines: p.lines || [], terms: p.terms || [], installments: p.installments ?? null, schedule: p.schedule || null, client, lines_json: undefined };
  const sc = await quoteSchedule(env, out);
  return { ...out, schedule: sc.stages, schedule_custom: sc.custom, schedule_from_booking: sc.from_booking };
}

async function patchQuote(env, id, body) {
  const q = await getQuote(env, id);
  if (!q) return fail(404, "quote_not_found");
  const lines = Array.isArray(body.lines)
    ? body.lines.map((l) => ({ key: text(l.key, 40), name: text(l.name, 160), services: (l.services || []).map((s) => text(s, 200)).slice(0, 30), amount: Math.max(0, int(l.amount)) })).filter((l) => l.name)
    : q.lines;
  if (!lines.length) return fail(400, "no_lines", "A quotation needs at least one line.");
  /* term sheet: undefined = keep, null = back to the standard schedule, a list = your own stages (must add up to 100%) */
  const rawSched = parse((await one(env, `SELECT lines_json FROM crm_quotes WHERE id=?`, id))?.lines_json, {}).schedule || null;
  let sched = rawSched;
  if (body.schedule === null) sched = null;
  else if (body.schedule !== undefined) {
    sched = cleanSchedule(body.schedule);
    if (!sched) return fail(400, "no_stages", "The term sheet needs at least one payment stage.");
    if (!pctTotalOk(sched)) return fail(400, "schedule_pct", `The payment stages add up to ${Math.round(sched.reduce((a, x) => a + x.pct, 0) * 100) / 100}%. They must add up to 100%.`);
  }
  let inst = body.installments === undefined ? q.installments : (int(body.installments) >= 1 ? Math.min(24, int(body.installments)) : null);
  if (Array.isArray(body.schedule) && sched) inst = sched.length;   /* the quotation's "divided into N installments" matches the term sheet */
  const dt = ["none", "flat", "percent"].includes(body.discount_type) ? body.discount_type : q.discount_type;
  const dv = body.discount_value !== undefined ? int(body.discount_value) : q.discount_value;
  const price = priceQuote(lines, dt, dv);
  const auto = termsFor(lines, inst);   /* terms follow the events and the installment count */
  const reason = body.discount_reason !== undefined ? text(body.discount_reason, 200) : q.discount_reason;
  const notes = body.notes !== undefined ? text(body.notes, 1000) : q.notes;
  const eventDate = body.event_date !== undefined ? isoDate(body.event_date) : q.event_date;
  await run(env, `UPDATE crm_quotes SET lines_json=?, subtotal=?, discount_type=?, discount_value=?, discount_amount=?, discount_reason=?, total=?, notes=?, event_date=?, updated_at=? WHERE id=?`,
    JSON.stringify({ lines, terms: auto.terms, installments: auto.installments, ...(sched ? { schedule: sched } : {}) }), price.subtotal, price.discount_type, price.discount_value, price.discount_amount, reason, price.total, notes, eventDate, nowText(), id);
  if (q.booking_id) {   // the accepted quotation drives the booking's agreed amount
    const b = await one(env, `SELECT final_quote_id FROM bookings WHERE id=?`, q.booking_id);
    if (b && b.final_quote_id === id) {
      await run(env, `UPDATE bookings SET agreed_total=?, discount_total=?, updated_at=? WHERE id=?`, price.total, price.discount_amount, nowText(), q.booking_id);
      await rebalanceMilestones(env, q.booking_id, price.total);
      if (body.schedule !== undefined) await scheduleToBooking(env, q.booking_id, sched || standardForLines(lines), price.total);
      await leadValueFromBooking(env, q.booking_id, price.total);
      await dateFromQuote(env, q.booking_id, q.event_date, eventDate);
    }
  }
  return ok({ total: price.total, subtotal: price.subtotal, discount_amount: price.discount_amount });
}

function quoteForPdf(q) {
  return { lines: q.lines.map((l) => ({ ...l, services: l.services?.length ? l.services : [""] })), terms: q.terms || [], total: q.total, subtotal: q.subtotal, discount_amount: q.discount_amount,
    discount_label: q.discount_type === "percent" ? `${q.discount_value}%` : "", installments: q.installments };
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
async function quotePdfBytes(env, q) {
  const c = q.client || {};
  /* Dec 2026: a quotation that replaces one sent earlier says "Updated quotation · replaces the one sent on 25 Dec 2026" */
  const prev = q.client_id ? await one(env, `SELECT sent_at FROM crm_quotes WHERE client_id=? AND id!=? AND sent_at IS NOT NULL AND sent_at < ? ORDER BY sent_at DESC LIMIT 1`, q.client_id, q.id, q.sent_at || "9999").catch(() => null) : null;
  const d = prev?.sent_at ? new Date(String(prev.sent_at).replace(" ", "T") + "Z") : null;
  const note = d && !isNaN(d) ? (() => { const ist = new Date(d.getTime() + 330 * 60000); return `Updated quotation · replaces the one sent on ${ist.getUTCDate()} ${MON[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`; })() : "";
  return pdf.buildQuotationPdf({ client: { name: c.name || "Client", phone: c.phone || "", city: c.city || "", email: c.email || "" }, quote: { ...quoteForPdf(q), updated_note: note }, date: new Date(q.created_at.replace(" ", "T") + "Z") });
}

async function mail(env, { to, kind, relatedType, relatedId, tpl, attachments }) {
  if (!env.RESEND_API_KEY) throw Object.assign(new Error("no_api_key"), { code: "email_not_configured", status: 503 });
  try { return await sendEmail(env, { to, subject: tpl.subject, html: tpl.html, text: tpl.text, attachments, kind, relatedType, relatedId }); }
  catch (e) { await logFailedEmail(env, { to, kind, subject: tpl.subject, relatedType, relatedId, error: String(e.message).slice(0, 400) }).catch(() => {}); throw Object.assign(e, { code: "email_failed", status: 502 }); }
}

/* Sending a quotation (email or WhatsApp) moves the lead to Negotiation: forward only (a Lost / Not interested
   lead reopens; Booked is never touched), last contacted today, next follow-up in 2 days, and a line in the notes. */
async function quoteToNegotiation(env, q, via) {
  const sid = q.session_id || q.client?.source_session_id; if (!sid) return;
  await run(env, `INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`, sid);
  const lc = await one(env, `SELECT lead_status, follow_up_notes FROM lead_crm WHERE session_id=?`, sid); if (!lc) return;
  const st = lc.lead_status || "New"; if (st === "Booked") return;
  const to = ["Lost", "Not Interested"].includes(st) || (RANK[st] || 0) < RANK.Negotiation ? "Negotiation" : st;
  const today = istParts().ymd, inr = (n) => "₹" + Math.round(+n || 0).toLocaleString("en-IN");
  const line = `${dLabel()}: Quotation${q.version ? " v" + q.version : ""} sent ${via} – ${inr(q.total)}${q.discount_amount > 0 ? ` (discount ${inr(q.discount_amount)})` : ""}`;
  await run(env, `UPDATE lead_crm SET lead_status=?, last_contacted_date=?, next_follow_up=?, follow_up_notes=?, updated_at=? WHERE session_id=?`,
    to, today, addDays(today, 2), lc.follow_up_notes ? line + "\n" + lc.follow_up_notes : line, nowText(), sid);
}
async function sendQuote(env, id, body) {
  const q = await getQuote(env, id);
  if (!q) return fail(404, "quote_not_found");
  const to = text(body.to || q.client?.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const bytes = await quotePdfBytes(env, q);
  const filename = `Quotation_${safeName(q.client?.name)}_${dmy(istParts().ymd)}.pdf`;
  const tpl = quotationEmail({ clientName: q.client?.name || "there", quote: { lines: q.lines, total: q.total, installments: q.installments },
    discount: q.discount_amount > 0 ? { type: q.discount_type, value: q.discount_value, amount: q.discount_amount } : null, pdfFilename: filename });
  await mail(env, { to, kind: "quotation", relatedType: "quote", relatedId: id, tpl, attachments: [{ filename, content: toBase64(bytes) }] });
  await run(env, `UPDATE crm_quotes SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=?, updated_at=? WHERE id=?`, nowText(), nowText(), id);
  await audit(env, "send_quotation", "quotation", id, {});
  await quoteToNegotiation(env, q, "by email");
  return ok({ sent_to: to });
}

/* ------------------------------------------------------------------ */
/* Invoices                                                            */
/* ------------------------------------------------------------------ */
async function createInvoice(env, body) {
  const d = await bookingDetail(env, text(body.booking_id, 60));
  if (!d) return fail(404, "booking_not_found");
  const { booking, client, money } = d;
  const { ymd, ddmm } = istParts();
  const nextMs = d.milestones.find((m) => m.due > 0);
  const invoiceAmount = body.invoice_amount !== undefined && body.invoice_amount !== "" ? int(body.invoice_amount) : nextMs ? nextMs.due : money.due;
  if (invoiceAmount <= 0) return fail(400, "invalid_amount", "Enter the amount this invoice is for.");
  const number = await nextInvoiceNumber(env, ddmm);
  const id = uid();
  const evLabel = text(body.event_label, 160) || booking.event_type || "Wedding";
  const due = body.due_date === "" ? null : isoDate(body.due_date) || nextMs?.due_date || null;
  const snapshot = { items: [{ label: "Total Amount", amount: money.total + int(booking.discount_total) }, ...(booking.discount_total ? [{ label: "Discount", amount: -int(booking.discount_total) }] : []), { label: "Paid Amount", amount: money.paid }], created_from_booking: booking.id };
  await run(env, `INSERT INTO invoices (id, number, booking_id, client_id, issued_on, due_date, event_label, billed_name, billed_city, billed_phone, billed_email,
      total_amount, discount_amount, paid_amount, amount_due, invoice_amount, notes, status, snapshot_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    id, number, booking.id, client.id, ymd, due, evLabel, client.name, client.city || "", client.phone || "", client.email || null,
    money.total + int(booking.discount_total), int(booking.discount_total), money.paid, money.due, invoiceAmount, text(body.notes, 500), JSON.stringify(snapshot), nowText(), nowText());
  await audit(env, "create_invoice", "invoice", id, { number });
  return ok({ id, number });
}

/* ---------- A payment recorded = an invoice for it ----------
   Recording a payment makes a paid invoice for that amount (or marks your open invoice for the same amount as paid),
   so you don't have to raise one by hand. Editing or deleting the payment updates or voids that invoice. */
async function invoiceForPayment(env, bookingId, paymentId) {
  const p = await one(env, `SELECT * FROM payments WHERE id=? AND booking_id=?`, paymentId, bookingId);
  if (!p) return fail(404, "payment_not_found");
  if (p.invoice_id && await one(env, `SELECT id FROM invoices WHERE id=? AND status!='void'`, p.invoice_id)) return ok({ id: p.invoice_id, existing: true });
  const d = await bookingDetail(env, bookingId);
  const { booking, client, money } = d;
  const paidUpTo = (await one(env, `SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE booking_id=? AND (received_on < ? OR (received_on = ? AND created_at <= ?))`, bookingId, p.received_on, p.received_on, p.created_at)).s;
  const before = paidUpTo - p.amount;
  let cum = 0, stage = p.milestone_id ? d.milestones.find((m) => m.id === p.milestone_id) : null;
  if (!stage) for (const m of d.milestones) { cum += m.amount; if (cum > before) { stage = m; break; } }
  const note = `Received ₹${p.amount.toLocaleString("en-IN")} on ${dmy(p.received_on)}${p.mode ? " via " + p.mode : ""}${stage ? " towards " + stage.label : ""}. Thank you.`;
  const due = Math.max(0, money.total - paidUpTo);
  const open = await one(env, `SELECT id FROM invoices WHERE booking_id=? AND status IN ('draft','sent') AND invoice_amount=? AND id NOT IN (SELECT invoice_id FROM payments WHERE invoice_id IS NOT NULL) ORDER BY issued_on, number LIMIT 1`, bookingId, p.amount);
  let id;
  if (open) {
    id = open.id;
    await run(env, `UPDATE invoices SET status='paid', paid_amount=?, amount_due=?, total_amount=?, discount_amount=?, updated_at=? WHERE id=?`, paidUpTo, due, money.total + int(booking.discount_total), int(booking.discount_total), nowText(), id);
  } else {
    const [y, mo, dd] = String(p.received_on).split("-");
    const number = await nextInvoiceNumber(env, dd + mo);
    id = uid();
    const snapshot = { items: [{ label: "Total Amount", amount: money.total + int(booking.discount_total) }, ...(booking.discount_total ? [{ label: "Discount", amount: -int(booking.discount_total) }] : []), { label: "Paid Amount", amount: paidUpTo }], created_from_booking: booking.id, from_payment: p.id };
    await run(env, `INSERT INTO invoices (id, number, booking_id, client_id, issued_on, due_date, event_label, billed_name, billed_city, billed_phone, billed_email,
        total_amount, discount_amount, paid_amount, amount_due, invoice_amount, notes, status, snapshot_json, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)`,
      id, number, booking.id, client.id, p.received_on, p.received_on, booking.event_type || "Wedding", client.name, client.city || "", client.phone || "", client.email || null,
      money.total + int(booking.discount_total), int(booking.discount_total), paidUpTo, due, p.amount, note, JSON.stringify(snapshot), nowText(), nowText());
  }
  await run(env, `UPDATE payments SET invoice_id=? WHERE id=?`, id, p.id);
  await audit(env, "invoice_for_payment", "invoice", id, { payment: p.id, amount: p.amount });
  const inv = await one(env, `SELECT id, number FROM invoices WHERE id=?`, id);
  return ok({ id, number: inv.number, matched: !!open });
}
/* The payment changed or was removed: its invoice follows. */
async function paymentInvoiceAfter(env, bookingId, payment, removed) {
  if (!payment || !payment.invoice_id) return;
  const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, payment.invoice_id);
  if (!inv || inv.status === "void") return;
  const auto = parse(inv.snapshot_json, {}).from_payment === payment.id;
  if (removed) {
    if (auto) await run(env, `UPDATE invoices SET status='void', notes=?, updated_at=? WHERE id=?`, `Void: the payment was deleted. ${inv.notes || ""}`.slice(0, 500), nowText(), inv.id);
    else await run(env, `UPDATE invoices SET status=?, updated_at=? WHERE id=?`, inv.sent_at ? "sent" : "draft", nowText(), inv.id);
    return;
  }
  const p = await one(env, `SELECT * FROM payments WHERE id=?`, payment.id);
  if (!p || !auto) return;
  const d = await bookingDetail(env, bookingId);
  const paidUpTo = (await one(env, `SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE booking_id=? AND (received_on < ? OR (received_on = ? AND created_at <= ?))`, bookingId, p.received_on, p.received_on, p.created_at)).s;
  const note = String(inv.notes || "").replace(/^Received ₹[\d,]+ on [^.]*?(?= towards|\.)/, `Received ₹${p.amount.toLocaleString("en-IN")} on ${dmy(p.received_on)}${p.mode ? " via " + p.mode : ""}`);
  await run(env, `UPDATE invoices SET invoice_amount=?, issued_on=?, due_date=?, paid_amount=?, amount_due=?, notes=?, updated_at=? WHERE id=?`, p.amount, p.received_on, p.received_on, paidUpTo, Math.max(0, d.money.total - paidUpTo), note, nowText(), inv.id);
}

/* Which payment stage an invoice (made from a payment) is for, and whether that payment cleared the stage:
   paid on the stage up to and including this payment, against the stage amount. */
async function invoiceStage(env, inv) {
  const fp = (parse(inv.snapshot_json, {}) || {}).from_payment; if (!fp) return null;
  const p = await one(env, `SELECT p.id, p.amount, p.received_on, p.mode, p.created_at, p.milestone_id, m.label AS stage, m.amount AS stage_amount FROM payments p LEFT JOIN payment_milestones m ON m.id=p.milestone_id WHERE p.id=?`, fp);
  if (!p) return null;
  if (!p.milestone_id || p.stage == null) return { ...p, stage: null, left: null };
  const up = await one(env, `SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE milestone_id=? AND (received_on < ? OR (received_on = ? AND COALESCE(created_at,'') <= COALESCE(?,'')))`, p.milestone_id, p.received_on, p.received_on, p.created_at);
  return { ...p, left: Math.max(0, p.stage_amount - up.s) };
}
const stageNote = (st) => !st?.stage ? "" : st.left > 0 ? `${st.stage} – part payment (₹${Math.round(st.left).toLocaleString("en-IN")} still due on this stage)` : `${st.stage} – paid in full`;
async function invoicePdfBytes(env, inv) {
  const client = { name: inv.billed_name, city: inv.billed_city || "", phone: inv.billed_phone || "", email: inv.billed_email || "" };
  const invoice = { ...inv, total_amount: inv.total_amount, discount_amount: inv.discount_amount, stage_note: stageNote(await invoiceStage(env, inv)) };
  return pdf.buildInvoicePdf({ invoice, client, booking: {} });
}

async function patchInvoice(env, id, body) {
  const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id);
  if (!inv) return fail(404, "invoice_not_found");
  const f = {};
  if (body.due_date !== undefined) f.due_date = body.due_date === "" ? null : isoDate(body.due_date);
  if (body.issued_on !== undefined && isoDate(body.issued_on)) f.issued_on = isoDate(body.issued_on);
  if (body.invoice_amount !== undefined) { const n = int(body.invoice_amount); if (n <= 0) return fail(400, "invalid_amount");
    if (n !== inv.invoice_amount) {
      /* an invoice made from a payment follows that payment: change the payment instead */
      const fromPay = (parse(inv.snapshot_json, {}) || {}).from_payment;
      if (fromPay && await one(env, `SELECT id FROM payments WHERE id=?`, fromPay)) return fail(400, "from_payment", "This invoice was made from a payment. To change its amount, edit the payment.");
      /* no more than what is still due on the booking (plus this invoice's own share) */
      const b = await one(env, `SELECT id FROM bookings WHERE id=?`, inv.booking_id), d = b ? await bookingDetail(env, b.id) : null;
      if (d && n > d.money.due && n > inv.invoice_amount) return fail(400, "exceeds_due", `This is more than the ₹${Math.round(d.money.due).toLocaleString("en-IN")} still due on this booking.`);
    }
    f.invoice_amount = n; }
  if (body.event_label !== undefined) f.event_label = text(body.event_label, 160);
  if (body.notes !== undefined) f.notes = text(body.notes, 500);
  if (body.billed_email !== undefined) { const e = text(body.billed_email, 254).toLowerCase(); if (e && !isValidEmail(e)) return fail(400, "invalid_email"); f.billed_email = e || null; }
  if (body.refresh === true) {   // re-read totals and payments from the booking
    const d = await bookingDetail(env, inv.booking_id);
    if (d) { f.total_amount = d.money.total + int(d.booking.discount_total); f.discount_amount = int(d.booking.discount_total); f.paid_amount = d.money.paid; f.amount_due = d.money.due; }
  }
  if (["draft", "sent", "paid", "void"].includes(body.status)) f.status = body.status;
  const keys = Object.keys(f);
  if (!keys.length) return fail(400, "no_valid_fields");
  f.updated_at = nowText(); keys.push("updated_at");
  await run(env, `UPDATE invoices SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
  return ok();
}

async function sendInvoice(env, id, body) {
  const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id);
  if (!inv) return fail(404, "invoice_not_found");
  const to = text(body.to || inv.billed_email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const settings = await getSettings(env);
  const bytes = await invoicePdfBytes(env, inv);
  const filename = `Invoice_${inv.number}.pdf`;
  const tpl = invoiceEmail({ clientName: inv.billed_name, invoice: { ...inv, issued_on: dmy(inv.issued_on), due_date: dmy(inv.due_date) }, pdfFilename: filename, payment: settings });
  await mail(env, { to, kind: "invoice", relatedType: "invoice", relatedId: id, tpl, attachments: [{ filename, content: toBase64(bytes) }] });
  await run(env, `UPDATE invoices SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=?, billed_email=COALESCE(billed_email, ?), updated_at=? WHERE id=?`, nowText(), to, nowText(), id);
  await audit(env, "send_invoice", "invoice", id, { number: inv.number });
  return ok({ sent_to: to });
}

/* ------------------------------------------------------------------ */
/* Term sheet ("Payment Schedule & Terms")                             */
/* ------------------------------------------------------------------ */
async function termSheetBytes(env, bookingId) {
  const d = await bookingDetail(env, bookingId);
  if (!d) return null;
  const dates = d.events.map((e) => e.event_date).filter(Boolean).sort();
  const total = d.money.total;
  const bytes = pdf.buildTermSheetPdf({
    client: { name: d.client.name + (d.client.partner_name ? " & " + d.client.partner_name : ""), city: d.client.city || "", phone: d.client.phone || "", email: d.client.email || "" },
    event_label: d.booking.event_type || "Wedding", issued_on: istParts().ymd, event_date: dates[0] || "", total,
    stages: termStages(d.milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount, due_date: m.due_date })), total),
  });
  return { bytes, d, filename: `Payment_Schedule_Terms_${safeName(d.client.name)}.pdf` };
}

/* The same term sheet, straight from a quotation (before booking). */
async function quoteTermSheetBytes(env, id) {
  const q = await getQuote(env, id);
  if (!q) return null;
  const c = q.client || {}, stages = q.schedule;
  const bytes = pdf.buildTermSheetPdf({
    client: { name: (c.name || "Client") + (c.partner_name ? " & " + c.partner_name : ""), city: c.city || "", phone: c.phone || "", email: c.email || "" },
    event_label: "Wedding", issued_on: istParts().ymd, event_date: q.event_date || "", total: q.total, stages: termStages(stages, q.total),
  });
  return { bytes, q, filename: `Payment_Schedule_Terms_${safeName(c.name)}.pdf` };
}
async function sendQuoteTermSheet(env, id, body) {
  const t = await quoteTermSheetBytes(env, id);
  if (!t) return fail(404, "quote_not_found");
  const to = text(body.to || t.q.client?.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  if (t.q.schedule.reduce((n, m) => n + m.amount, 0) !== t.q.total) return fail(400, "schedule_mismatch", "The payment stages do not add up to the quotation total yet.");
  const stages = termStages(t.q.schedule, t.q.total);
  const tpl = termSheetEmail({ clientName: t.q.client?.name || "there", eventLabel: "wedding", total: t.q.total, stages, pdfFilename: t.filename });
  await mail(env, { to, kind: "term_sheet", relatedType: "quote", relatedId: id, tpl, attachments: [{ filename: t.filename, content: toBase64(t.bytes) }] });
  await audit(env, "send_term_sheet", "quote", id, { to, total: t.q.total, stages: stages.map((x) => ({ title: x.title, amount: x.amount })) });
  return ok({ sent_to: to });
}

async function sendTermSheet(env, bookingId, body) {
  const t = await termSheetBytes(env, bookingId);
  if (!t) return fail(404, "booking_not_found");
  const to = text(body.to || t.d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email. Download the PDF and send it yourself.");
  const sum = t.d.milestones.reduce((n, m) => n + m.amount, 0);
  if (sum !== t.d.money.total) return fail(400, "schedule_mismatch", "The payment stages do not add up to the agreed total yet. Tap Balance stages first.");
  const tpl = termSheetEmail({ clientName: t.d.client.name, eventLabel: t.d.booking.event_type || "event", total: t.d.money.total, stages: termStages(t.d.milestones.map((m) => ({ label: m.label, terms: m.terms, amount: m.amount, due_date: m.due_date })), t.d.money.total), pdfFilename: t.filename });
  await mail(env, { to, kind: "term_sheet", relatedType: "booking", relatedId: bookingId, tpl, attachments: [{ filename: t.filename, content: toBase64(t.bytes) }] });
  await audit(env, "send_term_sheet", "booking", bookingId, { to, total: t.d.money.total, stages: t.d.termPreview.map((x) => ({ title: x.title, amount: x.amount, sentence: x.sentence })) });
  return ok({ sent_to: to });
}

/* Replace the payment schedule with the standard stages for this booking's events (Pre-Wedding / Engagement / Wedding). */
async function applyStandardSchedule(env, bookingId) {
  const d = await bookingDetail(env, bookingId);
  if (!d) return fail(404, "booking_not_found");
  if (!detectCase(d.events).wed) return fail(400, "no_wedding", "The standard schedule needs a Wedding event on this booking. Add one under Timeline first (Pre-Wedding and Engagement are optional).");
  const stages = standardStages({ events: d.events, deliverables: d.deliverables, bookedOn: d.booking.booked_on });
  const amounts = splitByPct(stages.map((x) => x.pct), d.money.total);
  const st = [env.DB.prepare(`UPDATE payments SET milestone_id=NULL WHERE booking_id=?`).bind(bookingId), env.DB.prepare(`DELETE FROM payment_milestones WHERE booking_id=?`).bind(bookingId)];
  stages.forEach((x, i) => st.push(env.DB.prepare(`INSERT INTO payment_milestones (id, booking_id, label, due_date, amount, sort_order, terms) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(uid(), bookingId, x.label, x.due_date, amounts[i], i, x.terms)));
  await env.DB.batch(st);
  await audit(env, "standard_schedule", "booking", bookingId, { stages: stages.length });
  return ok({ stages: stages.length });
}

/* ------------------------------------------------------------------ */
/* Reminders, Drive links                                              */
/* ------------------------------------------------------------------ */
async function sendReminder(env, bookingId, body) {
  const d = await bookingDetail(env, bookingId);
  if (!d) return fail(404, "booking_not_found");
  const to = text(body.to || d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email address.");
  const m = body.all ? null : (body.milestone_id ? d.milestones.find((x) => x.id === body.milestone_id) : null) || d.milestones.find((x) => x.due > 0);
  if (body.milestone_id && !body.all && (!m || m.id !== body.milestone_id)) return fail(404, "stage_not_found");
  if (m && m.due <= 0) return fail(400, "stage_paid", "This stage is already paid in full.");
  if (!m && d.money.due <= 0) return fail(400, "nothing_due", "Nothing is due on this booking.");
  const settings = await getSettings(env);
  const lastInv = d.invoices[0];
  const tpl = paymentReminderEmail({ clientName: d.client.name, eventLabel: d.booking.event_type || "event", milestoneLabel: m ? m.label : "Balance",
    amountDue: m ? m.due : d.money.due, dueDate: m?.due_date ? dmy(m.due_date) : "As soon as possible", balance: d.money.due, invoiceNumber: lastInv?.number || "", payment: settings });
  await mail(env, { to, kind: "reminder", relatedType: "booking", relatedId: bookingId, tpl });
  await audit(env, "send_reminder", "booking", bookingId, { stage: m ? m.label : "Total balance", amount: m ? m.due : d.money.due });
  return ok({ sent_to: to });
}

async function sendDriveLink(env, bookingId, body) {
  const d = await bookingDetail(env, bookingId);
  if (!d) return fail(404, "booking_not_found");
  const to = text(body.to || d.client.email, 254).toLowerCase();
  if (!isValidEmail(to)) return fail(400, "no_email", "This client has no valid email address.");
  const links = (Array.isArray(body.links) ? body.links : []).map((l) => text(l, 500)).filter((l) => /^https?:\/\/\S+$/i.test(l)).slice(0, 12);
  if (!links.length) return fail(400, "no_links", "Add at least one https link.");
  const evs = (Array.isArray(body.events) ? body.events : []).map((x) => text(x, 60)).filter(Boolean).slice(0, 10);
  const tpl = driveLinkEmail({ clientName: d.client.name, eventLabel: eventsLabel(evs, d.booking.event_type || "event"), links, note: text(body.note, 800) });
  await mail(env, { to, kind: "drive_link", relatedType: "booking", relatedId: bookingId, tpl });
  const ids = Array.isArray(body.deliverable_ids) ? body.deliverable_ids : [];
  if (ids.length) await env.DB.batch(ids.slice(0, 20).map((x) => env.DB.prepare(`UPDATE deliverables SET status='delivered', delivered_on=?, updated_at=? WHERE id=? AND booking_id=?`).bind(istParts().ymd, nowText(), x, bookingId)));
  await audit(env, "send_drive_link", "booking", bookingId, { links: links.length });
  return ok({ sent_to: to });
}

/* ------------------------------------------------------------------ */
/* WhatsApp: a personal message with a secure link to the PDF          */
/* ------------------------------------------------------------------ */
/* The PDF behind a WhatsApp link (kartheekphotography.com/doc/…): the same PDF the CRM downloads. */
export async function docBytes(env, kind, id) {
  /* A quotation or term-sheet link opens the couple's latest SENT quotation, so an old link never shows an old price.
     Dec 2026: an unsent draft is never shown (a link once opened a draft you had not sent), and "latest" is the one sent
     last, not the highest version number. */
  if (kind === "q" || kind === "tq") { const cur = await one(env, `SELECT client_id FROM crm_quotes WHERE id=?`, id);
    if (!cur) return null;
    if (cur.client_id) { const nw = await one(env, `SELECT id FROM crm_quotes WHERE client_id=? AND (sent_at IS NOT NULL OR id=?) AND status!='superseded' ORDER BY COALESCE(sent_at, created_at) DESC, created_at DESC, version DESC LIMIT 1`, cur.client_id, id); if (nw) id = nw.id; } }
  if (kind === "q") { const q = await getQuote(env, id); return q ? { bytes: await quotePdfBytes(env, q), filename: `Quotation_${safeName(q.client?.name)}.pdf` } : null; }
  if (kind === "i") { const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id); return inv && inv.status !== "void" ? { bytes: await invoicePdfBytes(env, inv), filename: `Invoice_${inv.number}.pdf` } : null; }
  if (kind === "tb") { const t = await termSheetBytes(env, id); return t ? { bytes: t.bytes, filename: t.filename } : null; }
  if (kind === "tq") { const t = await quoteTermSheetBytes(env, id); return t ? { bytes: t.bytes, filename: t.filename } : null; }
  return null;
}
/* The main event on a quotation, in plain words (wedding first). */
const quoteEvent = (lines) => { const n = (lines || []).map((l) => String(l.name || "").toLowerCase());
  return n.some((x) => /^wedding/.test(x)) ? "wedding" : n.some((x) => /engagement/.test(x)) ? "engagement" : n.some((x) => /reception/.test(x)) ? "reception" : "wedding"; };
const WA_LABEL = { quote: "Quotation", invoice: "Invoice", term: "Term sheet", qterm: "Term sheet", reminder: "Payment reminder", drive: "Drive link" };
/* Greet whoever the WhatsApp goes to. When the number is a contact you added with a name (the groom,
   a parent…), the message says "Hi <that name>" instead of the couple's enquiry name. */
async function waCompose(env, body) {
  /* Main number for everything (Dec 2026): quotations, invoices, term sheets, reminders and Drive links go to the lead's current
     main number, even when the document was made before it changed. The message and the lead's contacts are looked up at the
     same time, and the contacts come back with the message for the "Send to" list (one trip – it was slow). */
  const contactsP = docSession(env, String(body.kind || ""), text(body.id, 64)).then((sid) => (sid ? contactsOf(env, sid) : null)).catch(() => null);
  const [res, ct] = await Promise.all([waComposeRaw(env, body), contactsP]); if (res.status !== 200) return res;
  let d = await res.clone().json().catch(() => null); if (!d || !d.text) return res;
  if (ct) d.choices = ct.phones.map((p) => ({ value: p.value, name: p.name || "", main: !!p.main }));
  const main = ct?.phones.find((p) => p.main);
  if (main && cleanPhone(main.value) !== cleanPhone(d.phone)) { d = { ...d, phone: cleanPhone(main.value) }; }
  if (!d.phone) return ok(d);
  const ten = String(d.phone).replace(/\D/g, "").slice(-10); if (ten.length !== 10) return ok(d);
  const hit = (ct?.phones || []).find((r) => r.origin === "added" && r.name && String(r.value).replace(/\D/g, "").slice(-10) === ten); if (!hit) return ok(d);
  const to = String(hit.name).trim().replace(/\s+/g, " "), from = firstName(d.name || ""); if (!to) return ok(d);
  const greeted = d.text.replace(/^Hi [^\n]*?(,| 😊)/u, (m, end) => `Hi ${to}${end}`);
  return ok({ ...d, name: hit.name, text: greeted });
}
/* Which lead a quotation / invoice / booking belongs to. */
async function docSession(env, kind, id) {
  const viaClient = async (clientId) => clientId ? (await one(env, `SELECT source_session_id FROM clients WHERE id=?`, clientId))?.source_session_id || null : null;
  if (kind === "quote" || kind === "qterm") { const q = await one(env, `SELECT session_id, client_id FROM crm_quotes WHERE id=?`, id); return q ? q.session_id || await viaClient(q.client_id) : null; }
  let bookingId = id;
  if (kind === "invoice") bookingId = (await one(env, `SELECT booking_id FROM invoices WHERE id=?`, id))?.booking_id;
  else if (kind !== "term" && kind !== "reminder" && kind !== "drive") return null;   /* Drive links (deliverables) go by booking too */
  const b = bookingId ? await one(env, `SELECT client_id FROM bookings WHERE id=?`, bookingId) : null;
  if (!b) return null;
  /* the client record may not point back to the lead; the booking's quotation does */
  return await viaClient(b.client_id) || (await one(env, `SELECT session_id FROM crm_quotes WHERE booking_id=? AND session_id IS NOT NULL ORDER BY version DESC LIMIT 1`, bookingId))?.session_id || null;
}
async function waComposeRaw(env, body) {
  const kind = String(body.kind || ""), id = text(body.id, 64);
  if (kind === "quote" || kind === "qterm") {
    const q = await getQuote(env, id); if (!q) return fail(404, "quote_not_found"); const c = q.client || {};
    if (kind === "quote") return ok({ phone: c.phone || "", name: c.name || "", text: quoteText({ name: c.name, event: quoteEvent(q.lines), date: q.event_date, total: q.total, discount: q.discount_amount, link: await shortDoc(env, "q", id) }) });
    const stages = q.schedule || [];
    if (stages.reduce((n, x) => n + x.amount, 0) !== q.total) return fail(400, "schedule_mismatch", "The payment stages do not add up to the quotation total yet.");
    return ok({ phone: c.phone || "", name: c.name || "", text: termText({ name: c.name, event: quoteEvent(q.lines), stages, total: q.total, link: await shortDoc(env, "tq", id) }) });
  }
  if (kind === "invoice") {
    const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id); if (!inv) return fail(404, "invoice_not_found");
    const b = await one(env, `SELECT event_type FROM bookings WHERE id=?`, inv.booking_id);
    const st = await invoiceStage(env, inv);
    /* First payment recorded on this booking? (nothing received before it) */
    const first = !!st && !(await one(env, `SELECT 1 AS x FROM payments WHERE booking_id=? AND id<>? AND (received_on < ? OR (received_on = ? AND COALESCE(created_at,'') < COALESCE(?,''))) LIMIT 1`, inv.booking_id, st.id, st.received_on, st.received_on, st.created_at));
    return ok({ phone: inv.billed_phone || "", name: inv.billed_name || "", text: invoiceText({ first, stageName: st?.stage || "", name: inv.billed_name, event: b?.event_type, stage: stageNote(st), number: inv.number, amount: inv.invoice_amount, due: inv.due_date, balance: inv.amount_due, paid: inv.status === "paid", settings: await getSettings(env), link: await shortDoc(env, "i", id) }) });
  }
  const d = await bookingDetail(env, id); if (!d) return fail(404, "booking_not_found");
  const c = d.client, event = d.booking.event_type;
  if (kind === "term") {
    if (d.milestones.reduce((n, x) => n + x.amount, 0) !== d.money.total) return fail(400, "schedule_mismatch", "The payment stages do not add up to the agreed total yet. Tap Balance stages first.");
    return ok({ phone: c.phone || "", name: c.name, text: termText({ name: c.name, event, stages: d.milestones, total: d.money.total, link: await shortDoc(env, "tb", id) }) });
  }
  if (kind === "reminder") {
    const ms = body.milestone_id && body.milestone_id !== "__all" ? d.milestones.find((x) => x.id === body.milestone_id) : null;
    if (body.milestone_id && body.milestone_id !== "__all" && !ms) return fail(404, "stage_not_found");
    const due = ms ? ms.due : d.money.due; if (due <= 0) return fail(400, "nothing_due", "Nothing is due here.");
    return ok({ phone: c.phone || "", name: c.name, text: reminderText({ name: c.name, event, stage: ms ? ms.label : "balance payment", due, dueDate: ms?.due_date, paid: d.money.paid, total: d.money.total, settings: await getSettings(env) }) });
  }
  if (kind === "drive") {
    const links = (Array.isArray(body.links) ? body.links : []).map((l) => text(l, 500)).filter((l) => /^https?:\/\/\S+$/i.test(l)).slice(0, 12);
    if (!links.length) return fail(400, "no_links", "Add at least one https link.");
    const events = (Array.isArray(body.events) ? body.events : []).map((x) => text(x, 60)).filter(Boolean).slice(0, 10);
    return ok({ phone: c.phone || "", name: c.name, text: driveText({ name: c.name, event, events, content: text(body.content, 20), links, note: text(body.note, 800) }) });
  }
  return fail(400, "bad_kind");
}
/* After WhatsApp opens: the message is listed with the emails, a quotation / invoice counts as sent, Drive deliverables as delivered. */
async function waLog(env, body) {
  const kind = String(body.kind || ""), id = text(body.id, 64), to = "WhatsApp " + text(body.phone, 20);
  if (!WA_LABEL[kind]) return fail(400, "bad_kind");
  const rel = kind === "quote" || kind === "qterm" ? "quote" : kind === "invoice" ? "invoice" : "booking";
  await run(env, `INSERT INTO email_log (to_email, kind, subject, related_type, related_id, status) VALUES (?, ?, ?, ?, ?, 'sent')`, to, "wa_" + kind, "WhatsApp · " + WA_LABEL[kind] + (body.label ? " · " + text(body.label, 80) : ""), rel, id);
  if (kind === "quote") await run(env, `UPDATE crm_quotes SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=?, updated_at=? WHERE id=?`, nowText(), nowText(), id);
  if (kind === "quote") { const q = await getQuote(env, id); if (q) await quoteToNegotiation(env, q, "on WhatsApp"); }
  if (kind === "invoice") await run(env, `UPDATE invoices SET status=CASE WHEN status='draft' THEN 'sent' ELSE status END, sent_at=COALESCE(sent_at, ?), updated_at=? WHERE id=?`, nowText(), nowText(), id);
  if (kind === "drive") { const ids = Array.isArray(body.deliverable_ids) ? body.deliverable_ids : [];
    if (ids.length) await env.DB.batch(ids.slice(0, 20).map((x) => env.DB.prepare(`UPDATE deliverables SET status='delivered', delivered_on=?, updated_at=? WHERE id=? AND booking_id=?`).bind(istParts().ymd, nowText(), String(x), id))); }
  await audit(env, "whatsapp_" + kind, rel, id, { to });
  return ok();
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */
async function overview(env, range = "all") {
  await reconcileUnbooked(env);
  const { ymd } = istParts();
  const cr = /^c:(\d{4}-\d\d-\d\d):(\d{4}-\d\d-\d\d)$/.exec(range || "");   /* custom range "c:from:to" (Dec 2026) */
  const since = cr ? cr[1] : range === "today" ? ymd : range === "month" ? ymd.slice(0, 8) + "01" : "0000-01-01", until = cr ? cr[2] : "9999-12-31";
  const in30 = addDays(ymd, 30), in7 = addDays(ymd, 7);
  const [bk, pays, leadsByStatus, upcoming, months, followups, overdue, dvDue, recent, leadCounts] = await Promise.all([
    all(env, `SELECT b.id, b.agreed_total, b.status,
        (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
        (SELECT COALESCE(SUM(COALESCE(actual_amount,planned_amount)),0) FROM booking_costs k WHERE k.booking_id=b.id) AS cost
      FROM bookings b WHERE b.status!='cancelled'`),
    one(env, `SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE received_on >= ?`, ymd.slice(0, 8) + "01"),
    all(env, `SELECT COALESCE(lc.lead_status,'New') AS status, COUNT(*) AS n, COALESCE(SUM(lc.booking_value),0) AS v
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id GROUP BY COALESCE(lc.lead_status,'New')`),
    all(env, `SELECT e.id, e.title, e.event_date, e.start_time, e.venue, e.city, b.id AS booking_id, b.title AS booking_title, c.name AS client_name
      FROM booking_events e JOIN bookings b ON b.id=e.booking_id JOIN clients c ON c.id=b.client_id
      WHERE e.event_date >= ? AND e.status!='cancelled' AND b.status!='cancelled' ORDER BY e.event_date LIMIT 8`, ymd),
    all(env, `SELECT substr(received_on,1,7) AS month, SUM(amount) AS total FROM payments WHERE received_on >= date('now','-5 months','start of month') GROUP BY substr(received_on,1,7) ORDER BY month`),
    all(env, `SELECT qs.session_id, qs.customer_name, qs.customer_phone, COALESCE(lc.next_follow_up, lc.next_contact_date) AS due_on, lc.lead_status
      FROM quote_sessions qs JOIN lead_crm lc ON lc.session_id=qs.session_id
      WHERE COALESCE(lc.next_follow_up, lc.next_contact_date) IS NOT NULL AND COALESCE(lc.next_follow_up, lc.next_contact_date) != ''
        AND substr(COALESCE(lc.next_follow_up, lc.next_contact_date),1,10) <= ? AND lc.lead_status NOT IN ('Booked','Lost','Not Interested')
      ORDER BY due_on LIMIT 8`, ymd),
    all(env, `SELECT m.id, m.label, m.due_date, m.amount, m.booking_id, b.title, c.name AS client_name,
        (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid,
        (SELECT COALESCE(SUM(x.amount),0) FROM payment_milestones x WHERE x.booking_id=m.booking_id AND (x.sort_order < m.sort_order OR (x.sort_order = m.sort_order AND x.rowid < m.rowid))) AS before_amt
      FROM payment_milestones m JOIN bookings b ON b.id=m.booking_id JOIN clients c ON c.id=b.client_id
      WHERE m.due_date IS NOT NULL AND m.due_date <= ? AND b.status!='cancelled' ORDER BY m.due_date LIMIT 50`, in7),
    all(env, `SELECT d.id, d.title, d.due_date, d.booking_id, b.title AS booking_title FROM deliverables d JOIN bookings b ON b.id=d.booking_id
      WHERE d.status!='delivered' AND d.due_date IS NOT NULL AND d.due_date <= ? ORDER BY d.due_date LIMIT 8`, in7),
    all(env, `SELECT at, action, entity, entity_id FROM audit_log ORDER BY id DESC LIMIT 8`),
    one(env, `SELECT COUNT(*) AS total, SUM(CASE WHEN date(first_seen_at) >= date('now','-7 days') THEN 1 ELSE 0 END) AS new7 FROM quote_sessions`),
  ]);
  const safe = (p, d, label) => p.catch((e) => { console.error("overview " + label, e); return d; });
  const [rng, series, costMix, outstanding, evMonths, leadsDaily, hotLeads, eventDays, dvStats] = await Promise.all([
    safe(one(env, `SELECT
        (SELECT COUNT(*) FROM quote_sessions WHERE substr(first_seen_at,1,10) >= ? AND substr(first_seen_at,1,10) <= ?) AS leads,
        (SELECT COUNT(*) FROM crm_quotes WHERE sent_at IS NOT NULL AND substr(sent_at,1,10) >= ? AND substr(sent_at,1,10) <= ?) AS quotes_sent,
        (SELECT COUNT(*) FROM bookings WHERE status!='cancelled' AND booked_on >= ? AND substr(booked_on,1,10) <= ?) AS booked_n,
        (SELECT COALESCE(SUM(agreed_total),0) FROM bookings WHERE status!='cancelled' AND booked_on >= ? AND substr(booked_on,1,10) <= ?) AS booked_v,
        (SELECT COALESCE(SUM(amount),0) FROM payments WHERE received_on >= ? AND substr(received_on,1,10) <= ?) AS received,
        (SELECT COUNT(*) FROM invoices WHERE issued_on >= ? AND substr(issued_on,1,10) <= ? AND status!='void') AS invoices_n`, since, until, since, until, since, until, since, until, since, until, since, until), {}, "range"),
    safe((async () => {
      const [y0, m0] = ymd.split("-").map(Number); const keys = [];
      for (let i = 11; i >= 0; i--) { const d = new Date(Date.UTC(y0, m0 - 1 - i, 1)); keys.push(d.toISOString().slice(0, 7)); }
      const from = keys[0] + "-01";
      const bk2 = await all(env, `SELECT substr(booked_on,1,7) AS m, SUM(agreed_total) AS v FROM bookings WHERE status!='cancelled' AND booked_on >= ? GROUP BY substr(booked_on,1,7)`, from);
      const pm2 = await all(env, `SELECT substr(received_on,1,7) AS m, SUM(amount) AS v FROM payments WHERE received_on >= ? GROUP BY substr(received_on,1,7)`, from);
      return keys.map((k) => ({ month: k, booked: bk2.find((x) => x.m === k)?.v || 0, received: pm2.find((x) => x.m === k)?.v || 0 }));
    })(), [], "series"),
    safe(all(env, `SELECT k.component, SUM(COALESCE(k.actual_amount,k.planned_amount)) AS total FROM booking_costs k JOIN bookings b ON b.id=k.booking_id WHERE b.status!='cancelled' GROUP BY k.component HAVING total>0 ORDER BY total DESC`), [], "costmix"),
    safe(all(env, `SELECT b.id, c.name AS client_name, b.agreed_total AS total, (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id) AS paid FROM bookings b JOIN clients c ON c.id=b.client_id WHERE b.status!='cancelled' ORDER BY (b.agreed_total - (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.booking_id=b.id)) DESC LIMIT 6`), [], "outstanding"),
    safe(all(env, `SELECT substr(e.event_date,1,7) AS month, COUNT(*) AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id WHERE e.event_date >= ? AND e.status!='cancelled' AND b.status!='cancelled' GROUP BY substr(e.event_date,1,7) ORDER BY month LIMIT 6`, ymd), [], "events"),
    safe(all(env, `SELECT substr(first_seen_at,1,10) AS d, COUNT(*) AS n FROM quote_sessions WHERE substr(first_seen_at,1,10) >= ? GROUP BY substr(first_seen_at,1,10)`, addDays(ymd, -13)), [], "leadsdaily"),
    safe((async () => {
      /* Leads that need a call: marked Hot, or back on the website after our last contact. Works before migration 0012 too (no interest column). */
      const q = (cols) => `SELECT qs.session_id, qs.customer_name, qs.customer_phone, qs.last_activity_at, COALESCE(lc.lead_status,'New') AS lead_status, lc.last_contacted_date${cols} AS interest_cols,
        (SELECT CAST(json_extract(q.quote_json,'$.total') AS REAL) FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS value,
        (SELECT q.event_date FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS event_date
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id WHERE COALESCE(lc.lead_status,'New') NOT IN ('Booked','Not Interested') ORDER BY qs.last_activity_at DESC LIMIT 300`;
      try { return await all(env, q(", lc.interest, lc.interest_note").replace(" AS interest_cols", "")); }
      catch (e) { if (!/interest/i.test(String(e && e.message))) throw e; return await all(env, q("").replace(" AS interest_cols", "")); }
    })(), [], "hot"),
    safe(all(env, `SELECT e.event_date AS d, COUNT(*) AS n FROM booking_events e JOIN bookings b ON b.id=e.booking_id WHERE e.event_date >= ? AND e.event_date <= ? AND e.status!='cancelled' AND b.status!='cancelled' GROUP BY e.event_date`, ymd, addDays(ymd, 83)), [], "eventdays"),
    safe(one(env, `SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN d.status='delivered' THEN 1 ELSE 0 END),0) AS done FROM deliverables d JOIN bookings b ON b.id=d.booking_id WHERE b.status!='cancelled'`), { total: 0, done: 0 }, "dv"),
  ]);
  const booked = bk.reduce((s, b) => s + b.agreed_total, 0), received = bk.reduce((s, b) => s + b.paid, 0), cost = bk.reduce((s, b) => s + b.cost, 0);
  const dueMilestones = overdue.map((m) => { const leftover = Math.max(0, m.paid - m.before_amt); const due = Math.max(0, m.amount - leftover);
    return { id: m.id, label: m.label, due_date: m.due_date, amount: m.amount, due, booking_id: m.booking_id, title: m.title, client_name: m.client_name, overdue: m.due_date < ymd }; }).filter((m) => m.due > 0);
  const upcoming30 = upcoming.filter((e) => e.event_date <= in30).length;
  return ok({
    today: ymd,
    kpis: { bookings: bk.length, booked_value: booked, received, pending: Math.max(0, booked - received), cost, profit: booked - cost, margin: booked ? Math.round((booked - cost) / booked * 100) : 0,
      received_this_month: pays?.total || 0, leads_total: leadCounts?.total || 0, leads_new_7d: leadCounts?.new7 || 0, events_30d: upcoming30 },
    range: { key: range, leads: 0, quotes_sent: 0, booked_n: 0, booked_v: 0, received: 0, invoices_n: 0, ...rng }, series, cost_mix: costMix, leads_daily: leadsDaily, hot_leads: hotLeads, event_days: eventDays, dv_stats: dvStats || { total: 0, done: 0 }, outstanding: outstanding.filter((o) => o.total - o.paid > 0), events_by_month: evMonths,
    pipeline: leadsByStatus, upcoming, months, followups, due_milestones: dueMilestones, deliverables_due: dvDue,
    recent,
  });
}

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */
/* Booked means booked: one booking per lead. Idempotent. */
/* Add any standard deliverables a booking is missing (never removes or changes existing ones). */
async function ensureDeliverables(env, bookingId) {
  const b = await one(env, `SELECT final_quote_id FROM bookings WHERE id=?`, bookingId);
  if (!b) return { added: 0 };
  const quotes = await all(env, `SELECT lines_json FROM crm_quotes WHERE booking_id=? AND status='accepted' ORDER BY created_at`, bookingId);
  const lines = [], seen = new Set();
  for (const q of quotes) { const pl = parse(q.lines_json, {}); for (const l of (Array.isArray(pl) ? pl : pl.lines || [])) { const k = l.key + "|" + l.name; if (!seen.has(k)) { seen.add(k); lines.push(l); } } }
  if (!lines.length) { const fq = b.final_quote_id ? await one(env, `SELECT lines_json FROM crm_quotes WHERE id=?`, b.final_quote_id) : null; const pl = parse(fq?.lines_json, {}); lines.push(...(Array.isArray(pl) ? pl : pl.lines || [])); }
  const evs = await all(env, `SELECT id, event_key, title, status FROM booking_events WHERE booking_id=?`, bookingId);
  const have = await all(env, `SELECT event_id, title FROM deliverables WHERE booking_id=?`, bookingId);
  const has = new Set(have.map((d) => (d.event_id || "") + "|" + String(d.title).toLowerCase()));
  const st = [];
  const guessKey = (e) => {
    const k = String(e.event_key || "").toLowerCase(), t = String(e.title || "").toLowerCase();
    if (["prewedding", "engagement", "reception", "pellikuthuru", "pellikoduku", "vratham", "haldi", "wedding", "mehandi", "sangeeth"].includes(k)) return k;
    if (/pre[\s-]?wedding/.test(t)) return "prewedding";
    for (const [re, key] of [[/engagement/, "engagement"], [/reception/, "reception"], [/pellikuthuru/, "pellikuthuru"], [/pellikoduku/, "pellikoduku"], [/vratham/, "vratham"], [/haldi/, "haldi"], [/mehandi|mehendi/, "mehandi"], [/sangeet/, "sangeeth"], [/wedding/, "wedding"]]) if (re.test(t)) return key;
    return "";
  };
  const add = (ev, l) => {
    for (const [kind, title] of deliverablesForLine(l)) {
      const k = (ev?.id || "") + "|" + title.toLowerCase();
      if (has.has(k)) continue; has.add(k);
      st.push(env.DB.prepare(`INSERT INTO deliverables (id, booking_id, kind, title, status, event_id, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?)`).bind(uid(), bookingId, kind, title, ev?.id || null, nowText()));
    }
  };
  /* Driven by the booking's events (works even if the original quotation lines are missing), using the quote line for details when found. */
  for (const ev of evs) {
    if (ev.status === "cancelled") continue;
    const line = lines.find((l) => l.key !== "albums" && ((l.key && ev.event_key === l.key) || String(ev.title).toLowerCase() === String(l.name || "").toLowerCase()));
    const key = guessKey(ev);
    if (!line && !key) continue;
    add(ev, line ? { ...line, key: line.key || key } : { key, name: ev.title });
  }
  for (const l of lines) if (l.key === "albums") add(null, l);
  if (st.length) await env.DB.batch(st);
  return { added: st.length };
}

/* Apply a website quote to a booking: replace it, add to it, or start a separate booking. Nothing is deleted. */
async function applyWebsiteQuote(env, bookingId, { wqId = "", sessionId = "", mode = "replace" } = {}) {
  const b = await one(env, `SELECT * FROM bookings WHERE id=?`, bookingId);
  if (!b) return fail(404, "booking_not_found");
  const client = await one(env, `SELECT * FROM clients WHERE id=?`, b.client_id);
  const sid = sessionId || client?.source_session_id;
  const wq = wqId ? await one(env, `SELECT id, session_id, event_date, quote_json FROM quotes WHERE id=?`, wqId)
    : sid ? await one(env, `SELECT id, session_id, event_date, quote_json FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`, sid) : null;
  if (!wq) return fail(404, "quote_not_found", "No website quotation found for this lead.");
  const lines = (parse(wq.quote_json, {}).lines || []).map((l) => ({ key: l.key || "", name: l.name, services: l.services || [], amount: int(l.amount) })).filter((l) => l.name);
  if (!lines.length) return fail(400, "no_lines", "That website quotation has no lines.");
  const r = await (await createQuote(env, { client_id: b.client_id, lines })).json();
  if (!r.success) return json(400, r);
  const qid = r.id, eventDate = isoDate(wq.event_date), total = lines.reduce((n, l) => n + l.amount, 0);
  await run(env, `UPDATE crm_quotes SET source_quote_id=?, event_date=? WHERE id=?`, wq.id, eventDate, qid);
  if (mode === "new") {
    const nb = await bookFromQuote(env, qid, { mode: "new" });
    return ok({ booking_id: nb.booking_id, mode });
  }
  const evs = await all(env, `SELECT id, event_key, title, status FROM booking_events WHERE booking_id=?`, bookingId);
  const evLines = lines.filter((l) => l.key !== "albums");
  const wedIdx = Math.max(0, evLines.findIndex((l) => l.key === "wedding"));
  const same = (e, l) => (l.key && e.event_key === l.key) || String(e.title || "").toLowerCase() === String(l.name || "").toLowerCase();
  const st = [], used = new Set(); let order = evs.length;
  evLines.forEach((l, i) => {
    const e = evs.find((x) => same(x, l));
    if (e) { used.add(e.id); if (e.status === "cancelled") st.push(env.DB.prepare(`UPDATE booking_events SET status='planned' WHERE id=?`).bind(e.id)); if (i === wedIdx && eventDate) st.push(env.DB.prepare(`UPDATE booking_events SET event_date=COALESCE(event_date, ?) WHERE id=?`).bind(eventDate, e.id)); }
    else st.push(env.DB.prepare(`INSERT INTO booking_events (id, booking_id, event_key, title, event_date, city, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, 'planned', ?)`).bind(uid(), bookingId, l.key || "", text(l.name, 160), i === wedIdx ? eventDate : null, client?.city || "", order++));
  });
  let newTotal = total;
  if (mode === "replace") {
    evs.filter((e) => !used.has(e.id) && e.status !== "cancelled").forEach((e) => st.push(env.DB.prepare(`UPDATE booking_events SET status='cancelled' WHERE id=?`).bind(e.id)));
    if (b.final_quote_id) st.push(env.DB.prepare(`UPDATE crm_quotes SET status='superseded', updated_at=? WHERE id=? AND id!=?`).bind(nowText(), b.final_quote_id, qid));
    st.push(env.DB.prepare(`UPDATE bookings SET final_quote_id=?, agreed_total=?, discount_total=0, updated_at=? WHERE id=?`).bind(qid, total, nowText(), bookingId));
  } else {
    newTotal = int(b.agreed_total) + total;
    st.push(env.DB.prepare(`UPDATE bookings SET agreed_total=?, updated_at=? WHERE id=?`).bind(newTotal, nowText(), bookingId));
  }
  st.push(env.DB.prepare(`UPDATE crm_quotes SET booking_id=?, status='accepted', updated_at=? WHERE id=?`).bind(bookingId, nowText(), qid));
  [client?.source_session_id, wq.session_id].filter(Boolean).forEach((sess) => {
    st.push(env.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(sess));
    st.push(env.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, next_follow_up=NULL, next_contact_date=NULL, updated_at=? WHERE session_id=?`).bind(newTotal, b.client_id, nowText(), sess));
  });
  await env.DB.batch(st);
  await rebalanceMilestones(env, bookingId, newTotal);
  await ensureDeliverables(env, bookingId);
  await audit(env, "apply_website_quote", "booking", bookingId, { mode, total: newTotal });
  return ok({ booking_id: bookingId, mode, total: newTotal });
}

export async function bookFromSession(env, sessionId, { quoteId = "", title = "", mode = "", bookingId = "" } = {}) {
  const client = await ensureClientForSession(env, sessionId);
  if (!client) return { error: "lead_not_found", status: 404 };
  const live = await one(env, `SELECT id FROM bookings WHERE client_id=? AND status!='cancelled' ORDER BY created_at DESC LIMIT 1`, client.id);
  if (live) return { booking_id: live.id, existing: true };
  /* Booked again after being un-booked: bring the same booking back with all its data (events, payments, costs, deliverables), not a new one. */
  const old = await one(env, `SELECT id, agreed_total FROM bookings WHERE client_id=? AND status='cancelled' ORDER BY updated_at DESC, created_at DESC LIMIT 1`, client.id);
  if (old && !mode) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE bookings SET status='booked', updated_at=? WHERE id=?`).bind(nowText(), old.id),
      env.DB.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=?, client_id=?, next_follow_up=NULL, next_contact_date=NULL, updated_at=? WHERE session_id=?`).bind(old.agreed_total, client.id, nowText(), sessionId),
    ]);
    await audit(env, "rebook", "booking", old.id, {});
    return { booking_id: old.id, existing: true, reactivated: true };
  }
  /* Same phone number already has a live booking from another enquiry: ask whether to add to it, replace it, or start a new one. */
  const ph = String(client.phone || "").replace(/\D/g, "").slice(-10);
  if (ph.length === 10 && !mode) {
    const others = await all(env, `SELECT b.id, b.title, b.agreed_total, b.booked_on FROM bookings b JOIN clients c ON c.id=b.client_id
      WHERE b.status!='cancelled' AND c.id!=? AND substr(replace(replace(replace(c.phone,' ',''),'-',''),'+',''), -10)=? ORDER BY b.created_at DESC`, client.id, ph);
    if (others.length) return { choice: true, existing: others.map((o) => ({ id: o.id, title: o.title, total: o.agreed_total, booked_on: o.booked_on })) };
  }
  if ((mode === "add" || mode === "replace") && bookingId) {
    const r = await (await applyWebsiteQuote(env, bookingId, { sessionId, mode })).json();
    return r.success ? { booking_id: bookingId, mode } : { error: r.code || "apply_failed", body: r };
  }
  let qid = quoteId;
  if (!qid) {
    const existing = await one(env, `SELECT id FROM crm_quotes WHERE client_id=? AND booking_id IS NULL AND status IN ('draft','sent') ORDER BY version DESC LIMIT 1`, client.id);
    if (existing) qid = existing.id; else { const r = await (await createQuote(env, { client_id: client.id })).json(); if (!r.success) return { error: r.code || "quote_failed", body: r }; qid = r.id; }
  }
  return bookFromQuote(env, qid, { title });
}


/* ------------------------------------------------------------------ */
/* Enquiries logged by hand, and each couple's contact numbers/emails  */
/* ------------------------------------------------------------------ */
const CHANNELS = { instagram: "Instagram", whatsapp: "WhatsApp", call: "Call", referral: "Referral", inperson: "Met in person" };
const phoneOk = (v) => phoneValid(v);   /* Indian 10 digits, or + and a country code (Dec 2026) */
const PHONE_MSG = "Enter a 10-digit number, or + and the country code for other countries.";
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
const isManual = (sid) => String(sid || "").startsWith("m-");
const addDays2 = (n) => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);

/* New enquiry from Instagram / WhatsApp / a call / a referral: a lead like a website one, with a quotation to fill in.
   Nothing here goes to Meta: only a real build on the website sends a Meta Lead. */
async function createEnquiry(env, body) {
  const name = text(body.name, 120), channel = CHANNELS[body.channel] ? body.channel : null;
  if (!name) return fail(400, "name_required", "Enter the couple's name.");
  if (!channel) return fail(400, "channel_required", "Choose where they contacted you.");
  const phone = text(body.phone, 30), email = text(body.email, 160).toLowerCase(), city = text(body.location, 160), eventDate = isoDate(body.event_date);
  if (phone && !phoneOk(phone)) return fail(400, "bad_phone", PHONE_MSG);
  if (email && !emailOk(email)) return fail(400, "bad_email", "Enter a valid email.");
  const sid = "m-" + uid(), now = nowText();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location, first_seen_at, last_activity_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(sid, name, phone ? cleanPhone(phone) : "", email || null, city, now, now, now, now),
    /* someone you met in person starts at Negotiation, contacted today, follow-up in 3 days */
    channel === "inperson"
      ? env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, channel, last_contacted_date, next_follow_up, follow_up_notes, updated_at) VALUES (?, 'Negotiation', ?, ?, ?, ?, ?)`)
          .bind(sid, channel, addDays2(0), addDays2(3), `${shortIst()}: Met in person${text(body.note, 300) ? " – " + text(body.note, 300) : ""}`, now)
      : env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, channel, next_follow_up, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?, ?, ?)`)
      .bind(sid, channel, addDays2(0), `${shortIst()}: Enquiry – ${CHANNELS[channel]}`, now),
  ]);
  const client = await ensureClientForSession(env, sid);
  const qid = uid(), lines = [];
  { const auto = termsFor(lines, null); const price = priceQuote(lines, "none", 0);
    await run(env, `INSERT INTO crm_quotes (id, client_id, session_id, version, status, event_date, lines_json, subtotal, discount_type, discount_value, discount_amount, total, created_at, updated_at)
      VALUES (?, ?, ?, 1, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?)`, qid, client.id, sid, eventDate, JSON.stringify({ lines, terms: auto.terms, installments: auto.installments }),
      price.subtotal, price.discount_type, price.discount_value, price.discount_amount, price.total, now, now); }
  await audit(env, "create_enquiry", "lead", sid, { channel });
  return ok({ session_id: sid, quote_id: qid, client_id: client.id });
}
function shortIst() { const d = new Date(Date.now() + 5.5 * 3600e3); return `${String(d.getUTCDate()).padStart(2, "0")} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()]}`; }

/* Every number and email of a couple: what they typed on the website (locked), what you added, and what was replaced. */
async function contactsOf(env, sid) {
  /* the four lookups run at the same time (Dec 2026 – the Contacts popup was slow to open) */
  const [s, lc, qrows, extra] = await Promise.all([
    one(env, `SELECT session_id, customer_name, customer_phone, customer_email FROM quote_sessions WHERE session_id=?`, sid),
    one(env, `SELECT channel, main_phone, main_email FROM lead_crm WHERE session_id=?`, sid).catch(() => null),
    all(env, `SELECT customer_phone, customer_email FROM quotes WHERE session_id=? ORDER BY updated_at DESC`, sid).catch(() => []),
    all(env, `SELECT * FROM lead_contacts WHERE session_id=? ORDER BY created_at`, sid).catch(() => [])]);
  if (!s) return null;
  const manual = isManual(sid);
  const web = { phone: new Set(), email: new Set() };
  if (cleanPhone(s.customer_phone)) web.phone.add(cleanPhone(s.customer_phone));
  if (normEmail(s.customer_email)) web.email.add(normEmail(s.customer_email));
  for (const q of qrows) {
    if (cleanPhone(q.customer_phone)) web.phone.add(cleanPhone(q.customer_phone)); if (normEmail(q.customer_email)) web.email.add(normEmail(q.customer_email)); }
  const out = { session_id: sid, name: s.customer_name, channel: lc?.channel || null, manual, phones: [], emails: [], previous: [] };
  const mainP = cleanPhone(lc?.main_phone) || cleanPhone(s.customer_phone), mainE = normEmail(lc?.main_email) || normEmail(s.customer_email);
  const base = (kind, v, first) => ({ id: `base-${kind}-${v}`, kind, value: v, who: "couple", name: s.customer_name, locked: !manual, origin: manual ? "enquiry" : "website", first });
  [...web.phone].forEach((v, i) => out.phones.push(base("phone", v, i === 0 && cleanPhone(s.customer_phone) === v)));
  [...web.email].forEach((v, i) => out.emails.push(base("email", v, i === 0 && normEmail(s.customer_email) === v)));
  for (const c of extra) {
    const row = { id: c.id, kind: c.kind, value: c.value, who: c.who || "family", name: c.name || "", locked: false, origin: "added", added_on: String(c.created_at || "").slice(0, 10), removed_on: c.removed_at ? String(c.removed_at).slice(0, 10) : null };
    if (c.removed_at) out.previous.push(row); else (c.kind === "phone" ? out.phones : out.emails).push(row);
  }
  for (const r of out.phones) r.main = r.value === mainP; for (const r of out.emails) r.main = r.value === mainE;
  if (out.phones.length && !out.phones.some((r) => r.main)) out.phones[0].main = true;
  if (out.emails.length && !out.emails.some((r) => r.main)) out.emails[0].main = true;
  out.main_phone = out.phones.find((r) => r.main)?.value || ""; out.main_email = out.emails.find((r) => r.main)?.value || "";
  return out;
}
/* The main number/email also go to the client record, so quotes, invoices and the term sheet use them. */
/* Every couple record that belongs to a lead: the one made from it, and any its quotations point to
   (some were made without the link back to the lead). Plain lookups – they work on live D1. */
async function linkedClients(env, sid) {
  const a = await all(env, `SELECT id FROM clients WHERE source_session_id=?`, sid).catch(() => []);
  const b = await all(env, `SELECT DISTINCT client_id AS id FROM crm_quotes WHERE session_id=? AND client_id IS NOT NULL`, sid).catch(() => []);
  return [...new Set([...a, ...b].map((r) => r.id).filter(Boolean))];
}
async function syncClientContacts(env, sid, onlyChosen = false) {
  const c = await contactsOf(env, sid); if (!c) return;
  const lc = onlyChosen ? await one(env, `SELECT main_phone, main_email FROM lead_crm WHERE session_id=?`, sid).catch(() => null) : null;
  for (const id of await linkedClients(env, sid)) {
    if (!onlyChosen) await run(env, `UPDATE clients SET phone=?, email=?, updated_at=? WHERE id=?`, c.main_phone || "", c.main_email || null, nowText(), id);
    else {   /* one-time repair: only what was chosen as main, so nothing else typed on a booking is overwritten */
      if (lc?.main_phone) await run(env, `UPDATE clients SET phone=?, updated_at=? WHERE id=? AND COALESCE(phone,'')<>?`, c.main_phone, nowText(), id, c.main_phone);
      if (lc?.main_email) await run(env, `UPDATE clients SET email=?, updated_at=? WHERE id=? AND COALESCE(email,'')<>?`, c.main_email, nowText(), id, c.main_email);
    }
  }
}
/* One-time (Dec 2026): leads whose main number / email was changed before the couple records were all kept in step. */
/* One-time (Dec 2026): remove "Came from ad – {{campaign.name}} › {{ad.name}}" lines written before unfilled names were ignored. */
export async function cleanAdPlaceholderNotes(env) {
  if (await one(env, `SELECT value FROM crm_settings WHERE key='ad_placeholder_fix_v1'`).catch(() => null)) return 0;
  const rows = await all(env, `SELECT session_id, follow_up_notes FROM lead_crm WHERE follow_up_notes LIKE '%{{%'`).catch(() => []);
  for (const r of rows) {
    const kept = String(r.follow_up_notes).split("\n").filter((l) => !/Came from ad – .*\{\{/.test(l)).join("\n");
    if (kept !== r.follow_up_notes) await run(env, `UPDATE lead_crm SET follow_up_notes=? WHERE session_id=?`, kept, r.session_id);
  }
  await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES ('ad_placeholder_fix_v1', ?, datetime('now')) ON CONFLICT(key) DO NOTHING`, String(rows.length));
  return rows.length;
}
export async function repairMainContacts(env) {
  const flag = await one(env, `SELECT value FROM crm_settings WHERE key='main_sync_v1'`).catch(() => null); if (flag) return 0;
  const rows = await all(env, `SELECT session_id FROM lead_crm WHERE main_phone IS NOT NULL OR main_email IS NOT NULL`).catch(() => []);
  for (const r of rows) await syncClientContacts(env, r.session_id, true).catch((e) => console.error("main repair", r.session_id, e));
  await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES ('main_sync_v1', ?, datetime('now')) ON CONFLICT(key) DO NOTHING`, String(rows.length));
  return rows.length;
}
async function contactsRoute(env, m, sid, cid, action, body) {
  const s = await one(env, `SELECT session_id, customer_phone, customer_email FROM quote_sessions WHERE session_id=?`, sid);
  if (!s) return fail(404, "lead_not_found");
  await run(env, `INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`, sid);
  if (m === "GET" && !cid) return ok({ contacts: await contactsOf(env, sid) });
  const now = nowText();
  if (m === "POST" && !cid) {   // add a number or email
    const kind = body.kind === "email" ? "email" : "phone";
    const v = kind === "phone" ? cleanPhone(body.value) : normEmail(body.value);
    if (kind === "phone" ? !phoneOk(v) : !emailOk(v)) return fail(400, kind === "phone" ? "bad_phone" : "bad_email", kind === "phone" ? PHONE_MSG : "Enter a valid email.");
    const cur = await contactsOf(env, sid);
    if ([...cur.phones, ...cur.emails].some((r) => r.value === v)) return fail(409, "already_there", "That one is already saved for this couple.");
    const old = cur.previous.find((r) => r.value === v);
    if (old) await run(env, `UPDATE lead_contacts SET removed_at=NULL, who=?, name=?, updated_at=? WHERE id=?`, body.who === "couple" ? "couple" : "family", text(body.name, 80) || null, now, old.id);
    else await run(env, `INSERT INTO lead_contacts (id, session_id, kind, value, who, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, uid(), sid, kind, v, body.who === "couple" ? "couple" : "family", text(body.name, 80) || null, now, now);
    if (body.make_main) await run(env, `UPDATE lead_crm SET ${kind === "phone" ? "main_phone" : "main_email"}=? WHERE session_id=?`, v, sid);
    await syncClientContacts(env, sid);
    await audit(env, "add_contact", "lead", sid, { kind, value: v });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  if (m === "POST" && cid === "main") {   // make this the main number / email
    const kind = body.kind === "email" ? "email" : "phone", v = kind === "phone" ? cleanPhone(body.value) : normEmail(body.value);
    const cur = await contactsOf(env, sid);
    if (!(kind === "phone" ? cur.phones : cur.emails).some((r) => r.value === v)) return fail(404, "contact_not_found");
    await run(env, `UPDATE lead_crm SET ${kind === "phone" ? "main_phone" : "main_email"}=?, updated_at=? WHERE session_id=?`, v, now, sid);
    await syncClientContacts(env, sid);
    await audit(env, "main_contact", "lead", sid, { kind, from: kind === "phone" ? cur.main_phone : cur.main_email, to: v });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  if (m === "PATCH" && cid === "base") {   // an enquiry you logged: change its own number / email (the old one is kept under Previous)
    if (!isManual(sid)) return fail(403, "locked", "The number and email the couple typed on the website can't be changed. Add another one instead.");
    const kind = body.kind === "email" ? "email" : "phone", v = kind === "phone" ? cleanPhone(body.value) : normEmail(body.value);
    if (v && (kind === "phone" ? !phoneOk(v) : !emailOk(v))) return fail(400, kind === "phone" ? "bad_phone" : "bad_email", kind === "phone" ? PHONE_MSG : "Enter a valid email.");
    const oldV = kind === "phone" ? cleanPhone(s.customer_phone) : normEmail(s.customer_email);
    if (oldV === v) return ok({ contacts: await contactsOf(env, sid) });
    const st = [env.DB.prepare(`UPDATE quote_sessions SET ${kind === "phone" ? "customer_phone" : "customer_email"}=?, updated_at=? WHERE session_id=?`).bind(kind === "phone" ? v : (v || null), now, sid)];
    if (oldV) st.push(env.DB.prepare(`INSERT INTO lead_contacts (id, session_id, kind, value, who, name, removed_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'couple', 'Replaced', ?, ?, ?)`).bind(uid(), sid, kind, oldV, now, now, now));
    st.push(env.DB.prepare(`UPDATE lead_crm SET ${kind === "phone" ? "main_phone" : "main_email"}=NULL WHERE session_id=? AND ${kind === "phone" ? "main_phone" : "main_email"}=?`).bind(sid, oldV || "-"));
    await env.DB.batch(st);
    await syncClientContacts(env, sid);
    await audit(env, "edit_contact", "lead", sid, { kind, from: oldV, to: v });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  const row = cid ? await one(env, `SELECT * FROM lead_contacts WHERE id=? AND session_id=?`, cid, sid) : null;
  if (!row) return fail(404, "contact_not_found");
  if (m === "PATCH") {   // label
    await run(env, `UPDATE lead_contacts SET who=?, name=?, updated_at=? WHERE id=?`, body.who === "couple" ? "couple" : "family", text(body.name, 80) || null, now, cid);
    return ok({ contacts: await contactsOf(env, sid) });
  }
  if (m === "POST" && action === "restore") {
    await run(env, `UPDATE lead_contacts SET removed_at=NULL, updated_at=? WHERE id=?`, now, cid);
    await audit(env, "restore_contact", "lead", sid, { kind: row.kind, value: row.value });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  if (m === "DELETE" && action === "forever") {   // delete for good (only from Previous contacts)
    if (!row.removed_at) return fail(400, "remove_first", "Remove it first; it then moves to Previous contacts.");
    await run(env, `DELETE FROM lead_contacts WHERE id=?`, cid);
    await audit(env, "delete_contact", "lead", sid, { kind: row.kind, value: row.value });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  if (m === "DELETE") {   // remove = keep under Previous contacts (still recognises the couple), never deleted
    await env.DB.batch([env.DB.prepare(`UPDATE lead_contacts SET removed_at=?, updated_at=? WHERE id=?`).bind(now, now, cid),
      env.DB.prepare(`UPDATE lead_crm SET ${row.kind === "phone" ? "main_phone" : "main_email"}=NULL WHERE session_id=? AND ${row.kind === "phone" ? "main_phone" : "main_email"}=?`).bind(sid, row.value)]);
    await syncClientContacts(env, sid);
    await audit(env, "remove_contact", "lead", sid, { kind: row.kind, value: row.value });
    return ok({ contacts: await contactsOf(env, sid) });
  }
  return fail(405, "method_not_allowed");
}

/* Payment stage order. A new stage goes just before the Final payment stage (or last when there is none);
   the stages are renumbered 0, 1, 2… first so every stage has its own place. */
const isFinalStage = (label) => /\bfinal\b/i.test(String(label || ""));
async function stageSlot(env, bookingId) {
  const ms = await all(env, `SELECT id, label FROM payment_milestones WHERE booking_id=? ORDER BY sort_order, due_date, rowid`, bookingId);
  let at = ms.length; for (let i = ms.length - 1; i >= 0; i--) if (isFinalStage(ms[i].label)) at = i; else break;
  if (ms.length) await env.DB.batch(ms.map((x, i) => env.DB.prepare(`UPDATE payment_milestones SET sort_order=? WHERE id=?`).bind(i < at ? i : i + 1, x.id)));
  return at;
}
/* Save the order you set with the arrows: ids in their new order (all of this booking's stages). */
async function orderStages(env, bookingId, ids) {
  const ms = await all(env, `SELECT id FROM payment_milestones WHERE booking_id=?`, bookingId);
  const list = Array.isArray(ids) ? ids.map((x) => String(x)) : [];
  if (!ms.length || list.length !== ms.length || new Set(list).size !== list.length || !ms.every((x) => list.includes(x.id))) return fail(400, "bad_order", "The stages changed. Refresh and try again.");
  await env.DB.batch(list.map((id, i) => env.DB.prepare(`UPDATE payment_milestones SET sort_order=? WHERE id=? AND booking_id=?`).bind(i, id, bookingId)));
  await audit(env, "order_stages", "booking", bookingId, {});
  return ok();
}

export async function handle(context) {
  const { request, params } = context, env = freshEnv(context.env);   /* reads straight after a save see it */
  if (!env.DB) return fail(503, "d1_not_configured");
  syncInBackground(context, { force: request.method !== "GET" });   /* Meta ads: leads that reached Negotiation / Booked (background) */
  await runWordingUpdate(env).catch((e) => console.error("wording update", e));   /* one-time: old quotations get the new wording */
  const seg = (Array.isArray(params.path) ? params.path : [params.path]).filter(Boolean);
  const m = request.method;
  let body = {};
  if (["POST", "PATCH", "PUT", "DELETE"].includes(m)) { try { body = await request.json(); } catch { body = {}; } }
  const [a, id, b, cid] = seg;
  try {
    if (a === "overview" && m === "GET") return overview(env, new URL(request.url).searchParams.get("range") || "all");
    /* Meta check page (not in the menu): what each website lead sent to Meta and Meta's reply; POST runs a sync now */
    if (a === "meta-status" && m === "GET") return ok(await metaStatus(context.env));
    if (a === "meta-status" && m === "POST") { const r = await syncMetaEvents(context.env, { force: true }); return ok({ ran: r, ...(await metaStatus(context.env)) }); }
    if (a === "wa" && m === "POST") return waCompose(env, body);
    if (a === "wa-log" && m === "POST") return waLog(env, body);
    if (a === "doc-contacts" && m === "GET") {   /* "Send to" chooser (Dec 2026): the lead's numbers and emails for a quotation / booking / invoice */
      const u = new URL(request.url), sid = await docSession(env, String(u.searchParams.get("kind") || ""), text(u.searchParams.get("id"), 64)).catch(() => null);
      const c = sid ? await contactsOf(env, sid).catch(() => null) : null;
      return ok({ phones: (c?.phones || []).map((p) => ({ value: p.value, name: p.name || "", main: !!p.main })), emails: (c?.emails || []).map((p) => ({ value: p.value, name: p.name || "", main: !!p.main })) });
    }
    if (a === "settings") {
      if (m === "GET") return ok({ settings: await getSettings(env) });
      if (m === "PUT" || m === "PATCH") {
        /* PhonePe / GPay number: 10 digits, and never the personal number */
        const pp = String(body.phonepe ?? "").replace(/\D/g, "").slice(-10);
        if (pp && pp.length !== 10) return fail(400, "bad_phone", "Enter a 10-digit PhonePe / GPay number.");
        if (pp === "8309667795") return fail(400, "personal_number", "That is your personal number. Use the business number 8374967795.");
        const entries = Object.entries({ upi_id: text(body.upi_id, 120), phonepe: pp, bank_details: text(body.bank_details, 600), payment_note: text(body.payment_note, 400) });
        await env.DB.batch(entries.map(([k, v]) => env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind(k, v, nowText())));
        return ok({ settings: await getSettings(env) });
      }
    }
    if (a === "proof") {
      const key = new URL(request.url).searchParams.get("key") || "";
      if (!proofKeyOk(key)) return fail(400, "bad_key");
      if (!R2(env)) return fail(503, "storage_not_ready");
      if (m === "GET") { const o = await R2(env).get(key); if (!o) return fail(404, "not_found");
        return new Response(o.body, { status: 200, headers: { "Content-Type": o.httpMetadata?.contentType || "image/jpeg", "Cache-Control": "private, max-age=86400", "Content-Disposition": `inline; filename="${key.split("/").pop()}"` } }); }
      if (m === "DELETE") { if (key.startsWith("trash/")) return fail(400, "bad_key"); const binId = await trashProofs(env, key.split("/")[1], [key]); await audit(env, "delete_payment_proof", "booking", key.split("/")[1], { key, binId }); return binId ? ok({ bin_id: binId }) : fail(404, "not_found"); }
    }
    if (a === "enquiries" && m === "POST" && !id) return createEnquiry(env, body);
    if (a === "contacts" && id) return contactsRoute(env, m, id, b, cid, body);
    if (a === "leads-merge" && m === "POST") return mergeLeads(env, text(body.from, 80), text(body.into, 80));
    if (a === "leads-separate" && m === "POST") return separateQuote(env, text(body.session_id, 80), text(body.quote_id, 80));
    /* Call reminders on leads: GET ?session_id= · POST {session_id, due_at, note} · PATCH /:id {due_at} or {done:true} · DELETE /:id */
    if (a === "reminders") {
      try {
        if (!id && m === "GET") return ok({ reminders: await listReminders(env, { sid: new URL(request.url).searchParams.get("session_id") || null }) });
        if (!id && m === "POST") return ok({ reminder: await addReminder(env, body) });
        if (id && m === "PATCH") return ok({ reminder: body.done ? await doneReminder(env, id) : await moveReminder(env, id, body.due_at) });
        if (id && m === "DELETE") return ok(await deleteReminder(env, id));
      } catch (e) { if (e.status) return fail(e.status, "reminder_error", e.message); throw e; }
    }
    /* Website quotation versions (Rev 1, 2 …): delete hides the version and puts it in the Recycle bin.
       The website's own quote data is never changed; restore shows it again; delete-forever hides it for good. */
    if (a === "version-delete" && m === "POST") {
      const qid = text(body.quote_id, 80), rev = int(body.revision), sid = text(body.session_id, 120);
      if (!qid || !rev || !sid) return fail(400, "missing_version");
      const q = await one(env, `SELECT customer_name FROM quotes WHERE id=? AND session_id=?`, qid, sid); if (!q) return fail(404, "version_not_found");
      const id = uid(), total = Number(body.total) || 0;
      await run(env, `INSERT INTO recycle_bin (id, kind, label, sub, item_count, data, deleted_at) VALUES (?,?,?,?,?,?,?)`, id, "version",
        `${q.customer_name || "Lead"} · Rev ${int(body.rev_no) || rev}`, `₹${Math.round(total).toLocaleString("en-IN")} · website version`, 1, JSON.stringify({ versions: [{ quote_id: qid, revision: rev, session_id: sid }] }), nowText());
      await audit(env, "version_to_bin", "quote", qid, { revision: rev });
      return ok({ bin_id: id });
    }
    if (a === "bin") {
      try {
        if (!id && m === "GET") return ok({ items: (await all(env, `SELECT id, kind, label, sub, item_count, deleted_at, CASE WHEN kind='screenshot' THEN data END AS data FROM recycle_bin ORDER BY deleted_at DESC, rowid DESC LIMIT 1000`))
          .map((r) => { let thumb = null; if (r.data) { try { thumb = JSON.parse(r.data).proofs?.[0]?.trash || null; } catch {} } return { ...r, data: undefined, thumb }; }) });
        const ids = (id && id !== "restore" && id !== "purge" ? [id] : Array.isArray(body.ids) ? body.ids : []).map((x) => text(x, 60)).filter(Boolean).slice(0, 500);
        if (id === "restore" && m === "POST") { let n = 0; for (const x of ids) { const it = await one(env, `SELECT kind, data FROM recycle_bin WHERE id=?`, x); if (await restoreBin(env, x)) n++; if (it && R2(env) && (parse(it.data, {}) || {}).proofs?.length) await untrashProofs(env, it); } await audit(env, "restore_bin", "bin", "", { n }); return ok({ restored: n }); }
        if ((id === "purge" && m === "POST") || (id && id !== "purge" && id !== "restore" && m === "DELETE")) {
          if (!ids.length) return fail(400, "nothing_selected");
          for (const x of ids) { const it = await one(env, `SELECT kind, data FROM recycle_bin WHERE id=?`, x); if (it) try { await purgeFilesFor(env, it); } catch (e) { console.error("purge files", e); }
            if (it && it.kind === "version") for (const v of (parse(it.data, {}) || {}).versions || []) await run(env, `INSERT OR REPLACE INTO crm_settings (key, value) VALUES (?, '1')`, `rev_gone:${v.quote_id}:${v.revision}`); }
          await env.DB.batch(ids.map((x) => env.DB.prepare(`DELETE FROM recycle_bin WHERE id=?`).bind(x))); await audit(env, "purge_bin", "bin", "", { n: ids.length }); return ok({ deleted: ids.length });
        }
      } catch (e) { if (/no such table/i.test(String(e.message))) return fail(500, "bin_not_ready", "Recycle bin is not set up yet. Run: npx wrangler d1 migrations apply kartheek-quotes --remote"); throw e; }
    }
    if (a === "deliverables" && m === "GET") {
      const bks = await all(env, `SELECT b.id, b.title, b.event_type, b.status, c.name AS client_name, c.partner_name, c.phone FROM bookings b JOIN clients c ON c.id=b.client_id WHERE b.status!='cancelled' ORDER BY b.created_at DESC`);
      const evs = await all(env, `SELECT id, booking_id, title, event_date, venue, city FROM booking_events WHERE status!='cancelled' ORDER BY event_date IS NULL, event_date, sort_order, rowid`);
      const dvs = await all(env, `SELECT * FROM deliverables ORDER BY due_date IS NULL, due_date, created_at`);
      return ok({ bookings: bks.map((b) => ({ ...b, events: evs.filter((e) => e.booking_id === b.id), deliverables: dvs.filter((d) => d.booking_id === b.id) })) });
    }
    if (a === "bookings") {
      if (!id) {
        if (m === "GET") return listBookings(env);
        if (m === "POST") {   // convert a lead into a booking
          const r = await bookFromSession(env, text(body.session_id, 80), { quoteId: text(body.quote_id, 60), title: text(body.title, 160), mode: text(body.mode, 10), bookingId: text(body.booking_id, 60) });
          return r.error ? (r.body ? json(400, r.body) : fail(r.status || 400, r.error)) : ok(r);
        }
      } else if (!b) {
        if (m === "GET") { const d = await bookingDetail(env, id); if (!d) return fail(404, "booking_not_found"); let proofs = []; try { proofs = await listProofs(env, id); } catch (e) { console.error("proofs", e); } return ok({ ...d, proofs }); }
        if (m === "PATCH") {
          const f = {};
          if (body.title !== undefined) f.title = text(body.title, 160);
          if (body.event_type !== undefined) f.event_type = text(body.event_type, 60);
          if (["booked", "in_progress", "completed", "cancelled"].includes(body.status)) f.status = body.status;
          if (body.notes !== undefined) f.notes = text(body.notes, 2000);
          if (body.agreed_total !== undefined) f.agreed_total = Math.max(0, int(body.agreed_total));
          if (body.discount_total !== undefined) f.discount_total = Math.max(0, int(body.discount_total));
          const keys = Object.keys(f);
          if (!keys.length) return fail(400, "no_valid_fields");
          keys.push("updated_at"); f.updated_at = nowText();
          await run(env, `UPDATE bookings SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
          if (f.agreed_total !== undefined) { await rebalanceMilestones(env, id, f.agreed_total); await leadValueFromBooking(env, id, f.agreed_total); }
          return ok();
        }
        if (m === "DELETE") {
          const bk = await one(env, `SELECT client_id FROM bookings WHERE id=?`, id);
          if (!bk) return fail(404, "booking_not_found");
          const st = ["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables", "invoices", "crm_quotes"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE booking_id=?`).bind(id));
          st.push(env.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='booking' AND entity_id=?`).bind(id), env.DB.prepare(`DELETE FROM bookings WHERE id=?`).bind(id));
          await env.DB.batch(st);
          try { await r2DeletePrefix(env, `payments/${id}/`); } catch (e) { console.error("proofs", e); }
          await audit(env, "delete_booking", "booking", id, {});
          return ok();
        }
      } else if (b === "remind" && m === "POST") return sendReminder(env, id, body);
      else if (b === "stage-order" && m === "POST") return orderStages(env, id, body.ids);
      else if (b === "use-quote" && m === "POST") return ok(await updateBookingFromQuote(env, id, text(body.quote_id, 60)));
      else if (b === "apply-quote" && m === "POST") return applyWebsiteQuote(env, id, { wqId: text(body.quote_id, 80), mode: ["replace", "add", "new"].includes(body.mode) ? body.mode : "replace" });
      else if (b === "standard-deliverables" && m === "POST") { const r = await ensureDeliverables(env, id); await audit(env, "standard_deliverables", "booking", id, r); return ok(r); }
      else if (b === "term-sheet" && m === "GET") { const t = await termSheetBytes(env, id); return t ? pdfResponse(t.bytes, t.filename) : fail(404, "booking_not_found"); }
      else if (b === "term-sheet" && m === "POST") return sendTermSheet(env, id, body);
      else if (b === "standard-schedule" && m === "POST") return applyStandardSchedule(env, id);
      else if (b === "drive-link" && m === "POST") return sendDriveLink(env, id, body);
      else if (b === "notes" && m === "POST") {
        const t = text(body.body, 2000); if (!t) return fail(400, "empty_note");
        const nid = uid(); await run(env, `INSERT INTO crm_notes (id, entity_type, entity_id, body) VALUES (?, 'booking', ?, ?)`, nid, id, t); return ok({ id: nid });
      } else if (b === "payments" && cid && seg[4] === "invoice" && m === "POST") return invoiceForPayment(env, id, cid);
      else if (b === "payments" && cid && seg[4] === "proofs" && m === "POST") return addProof(env, id, cid, body);
      else if (b === "proofs" && m === "GET") return ok({ proofs: await listProofs(env, id) });
      else if (COLLECTIONS[b]) return childCrud(env, id, b, m, cid, body);
    }
    if (a === "clients" && id) {
      if (m === "GET") { const c = await one(env, `SELECT * FROM clients WHERE id=?`, id); return c ? ok({ client: c }) : fail(404, "client_not_found"); }
      if (m === "PATCH") {
        const f = {};
        for (const [k, max] of [["name", 120], ["partner_name", 120], ["phone", 30], ["city", 160], ["notes", 2000]]) if (body[k] !== undefined) f[k] = text(body[k], max);
        if (body.email !== undefined) { const e = text(body.email, 254).toLowerCase(); if (e && !isValidEmail(e)) return fail(400, "invalid_email", "Enter a valid email address."); f.email = e || null; }
        const keys = Object.keys(f); if (!keys.length) return fail(400, "no_valid_fields");
        keys.push("updated_at"); f.updated_at = nowText();
        await run(env, `UPDATE clients SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`, ...keys.map((k) => f[k]), id);
        /* The lead shows the same name, phone, email and city as the client. */
        const sync = [["name", "customer_name"], ["phone", "customer_phone"], ["email", "customer_email"], ["city", "event_location"]].filter(([k]) => f[k] !== undefined && !(k === "name" && !f[k]));
        if (sync.length) await run(env, `UPDATE quote_sessions SET ${sync.map(([, c]) => c + "=?").join(",")} WHERE session_id=(SELECT source_session_id FROM clients WHERE id=?)`, ...sync.map(([k]) => f[k]), id);
        return ok();
      }
      if (m === "DELETE") {
        const withLead = new URL(request.url).searchParams.get("lead") !== "0";
        const r = await binClient(env, id, { withLead });
        if (!r) return fail(404, "client_not_found");
        await audit(env, "bin_client", "client", id, { ...r.counts, withLead });
        return ok();
      }
    }
    if (a === "leads" && id && b === "client" && m === "POST") {   // make sure a client record exists for a lead (used by "Create quotation")
      const c = await ensureClientForSession(env, id); return c ? ok({ client_id: c.id }) : fail(404, "lead_not_found");
    }
    if (a === "quotes") {
      if (!id) {
        if (m === "GET") {
          const u = new URL(request.url), cl = u.searchParams.get("client_id"), sid = u.searchParams.get("session_id");
          const cols = `q.id, q.client_id, q.booking_id, q.version, q.status, q.event_date, q.subtotal, q.discount_amount, q.total, q.sent_at, q.created_at, q.updated_at, c.name AS client_name`;
          if (sid && !cl) {   /* a lead: every quotation of that couple, also one saved under the couple record without the lead's id (a draft was hidden that way, Dec 2026) */
            const ids = [...new Set([...(await all(env, `SELECT id FROM clients WHERE source_session_id=?`, sid)).map((r) => r.id), (await one(env, `SELECT client_id FROM lead_crm WHERE session_id=?`, sid).catch(() => null))?.client_id].filter(Boolean))];
            const rows = await all(env, `SELECT ${cols} FROM crm_quotes q LEFT JOIN clients c ON c.id=q.client_id WHERE q.session_id=?${ids.length ? ` OR q.client_id IN (${ids.map(() => "?").join(",")})` : ""} ORDER BY q.created_at DESC LIMIT 500`, sid, ...ids);
            return ok({ quotes: rows });
          }
          const rows = await all(env, `SELECT ${cols}
            FROM crm_quotes q LEFT JOIN clients c ON c.id=q.client_id WHERE (? IS NULL OR q.client_id=?) AND (? IS NULL OR q.session_id=?) ORDER BY q.created_at DESC LIMIT 500`, cl, cl, sid, sid);
          return ok({ quotes: rows });
        }
        if (m === "POST") return createQuote(env, body);
      } else if (!b) {
        if (m === "GET") { const q = await getQuote(env, id); return q ? ok({ quote: q }) : fail(404, "quote_not_found"); }
        if (m === "PATCH") return patchQuote(env, id, body);
        /* An untouched copy (opened with "Quotation", nothing changed, never sent) is removed when you leave it, so drafts don't pile up.
           Only a copy of a quotation that was already sent; the server checks all of it, so nothing you edited is ever removed this way. */
        if (m === "DELETE" && new URL(request.url).searchParams.get("untouched") === "1") {
          const q = await one(env, `SELECT id, client_id, status, sent_at, booking_id, created_at, updated_at FROM crm_quotes WHERE id=?`, id); if (!q) return ok({ removed: false });
          const sentOther = q.client_id ? await one(env, `SELECT id FROM crm_quotes WHERE client_id=? AND id!=? AND sent_at IS NOT NULL LIMIT 1`, q.client_id, id) : null;
          if (q.status !== "draft" || q.sent_at || q.booking_id || !sentOther || String(q.updated_at || "") !== String(q.created_at || "")) return ok({ removed: false });
          await run(env, `DELETE FROM crm_quotes WHERE id=?`, id); await audit(env, "remove_untouched_copy", "quote", id, {}); return ok({ removed: true }); }
        if (m === "DELETE") { const q = await one(env, `SELECT q.id, q.total, q.version, q.booking_id, q.status, c.name FROM crm_quotes q LEFT JOIN clients c ON c.id=q.client_id WHERE q.id=?`, id); if (!q) return fail(404, "quote_not_found");
          if (q.booking_id) { const bk = await one(env, `SELECT final_quote_id FROM bookings WHERE id=?`, q.booking_id); if (bk && bk.final_quote_id === id) return fail(409, "quote_in_use", "This is the accepted quotation for a booking, so it can't be deleted. Delete the booking (or accept a newer version) first."); }
          await binSimple(env, "quotation", "crm_quotes", id, `${q.name || "Client"} · quotation v${q.version}`, "₹" + Math.round(q.total).toLocaleString("en-IN")); await audit(env, "delete_quote", "quote", id, { version: q.version }); return ok(); }
      } else if (b === "send" && m === "POST") return sendQuote(env, id, body);
      else if (b === "term-sheet" && m === "GET") { const t = await quoteTermSheetBytes(env, id); return t ? pdfResponse(t.bytes, t.filename) : fail(404, "quote_not_found"); }
      else if (b === "term-sheet" && m === "POST") return sendQuoteTermSheet(env, id, body);
      else if (b === "accept" && m === "POST") return ok(await bookFromQuote(env, id, { title: text(body.title, 160), mode: ["update", "new"].includes(body.mode) ? body.mode : "" }));
      else if (b === "pdf" && m === "GET") {
        const q = await getQuote(env, id); if (!q) return fail(404, "quote_not_found");
        return pdfResponse(await quotePdfBytes(env, q), `Quotation_${safeName(q.client?.name)}_${dmy(istParts().ymd)}.pdf`);
      }
    }
    if (a === "invoices") {
      if (!id) {
        if (m === "GET") {
          const rows = await all(env, `SELECT id, number, booking_id, issued_on, due_date, billed_name, billed_email, invoice_amount, total_amount, paid_amount, amount_due, status, sent_at FROM invoices ORDER BY issued_on DESC, number DESC LIMIT 1000`);
          return ok({ invoices: rows });
        }
        if (m === "POST") return createInvoice(env, body);
      } else if (!b) {
        if (m === "GET") { const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id); if (!inv) return fail(404, "invoice_not_found");
          return ok({ invoice: { ...inv, from_payment: await invoiceStage(env, inv) } }); }
        if (m === "PATCH") return patchInvoice(env, id, body);
        if (m === "DELETE" && (await all(env, `SELECT id FROM payments WHERE invoice_id=?`, id)).length) {   /* an invoice for a payment: both go, the stage unticks */
          const inv = await one(env, `SELECT booking_id FROM invoices WHERE id=?`, id), pays = await all(env, `SELECT id FROM payments WHERE invoice_id=?`, id);
          await binPayments(env, inv.booking_id, pays.map((p) => p.id), [id], false); await audit(env, "bin_invoice", "invoice", id, { with_payments: pays.length }); return ok({ payments: pays.length }); }
        if (m === "DELETE") { const inv = await one(env, `SELECT number, billed_name, invoice_amount FROM invoices WHERE id=?`, id); if (!inv) return fail(404, "invoice_not_found"); await binSimple(env, "invoice", "invoices", id, "Invoice #" + inv.number, `${inv.billed_name} · ₹${Math.round(inv.invoice_amount).toLocaleString("en-IN")}`); await audit(env, "bin_invoice", "invoice", id, {}); return ok(); }
      } else if (b === "send" && m === "POST") return sendInvoice(env, id, body);
      else if (b === "pdf" && m === "GET") {
        const inv = await one(env, `SELECT * FROM invoices WHERE id=?`, id); if (!inv) return fail(404, "invoice_not_found");
        return pdfResponse(await invoicePdfBytes(env, inv), `Invoice_${inv.number}.pdf`);
      }
    }
    /* ---- Notifications (push subscriptions, inbox, preferences) ---- */
    if (a === "push") {
      if (id === "key" && m === "GET") return ok({ key: env.VAPID_PUBLIC_KEY || null, configured: !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) });
      if (id === "subscribe" && m === "POST") {
        const ep = text(body.endpoint, 700), k = body.keys || {};
        if (!/^https:\/\//.test(ep) || !k.p256dh || !k.auth) return fail(400, "bad_subscription");
        await env.DB.prepare(`INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, label, created_at, fail_count) VALUES (?, ?, ?, ?, ?, ?, 0)
          ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, label=excluded.label, fail_count=0`).bind(uid(), ep, text(k.p256dh, 200), text(k.auth, 100), text(body.label, 80), nowText()).run();
        return ok({});
      }
      if (id === "unsubscribe" && m === "POST") { await env.DB.prepare(`DELETE FROM push_subscriptions WHERE endpoint=?`).bind(text(body.endpoint, 700)).run(); return ok({}); }
      if (id === "devices" && m === "GET") return ok({ devices: await all(env, `SELECT id, endpoint, label, created_at, last_ok_at, fail_count FROM push_subscriptions ORDER BY created_at DESC`) });
      if (id === "test" && m === "POST") { const r = await notify(env, { kind: "test", title: "Test notification", body: "Notifications are working on this phone.", url: "/crm/#/overview", force: true, urgency: "high" }); return ok(r); }
      if (id === "run-reminders" && m === "POST") return ok({ results: await runReminders(env, new Date(), true) });
    }
    if (a === "notifications") {
      if (!id && m === "GET") {
        /* "Clear" hides everything up to that moment (rows are kept so the daily digests are never re-sent). */
        const cl = await one(env, `SELECT value FROM crm_settings WHERE key='notif_cleared_at'`).catch(() => null), since = (cl && cl.value) || "";
        const dj = await one(env, `SELECT value FROM crm_settings WHERE key='notif_dismissed'`).catch(() => null); let gone = []; try { gone = JSON.parse((dj && dj.value) || "[]"); } catch {}
        const rows = (await all(env, `SELECT id, kind, title, body, url, created_at, read_at FROM notifications WHERE created_at > ? ORDER BY created_at DESC, rowid DESC LIMIT 200`, since)).filter((r) => !gone.includes(r.id)).slice(0, 60);
        const unread = { n: (await all(env, `SELECT id FROM notifications WHERE read_at IS NULL AND created_at > ?`, since)).filter((r) => !gone.includes(r.id)).length };
        return ok({ notifications: rows, unread: unread?.n || 0 });
      }
      if (id === "clear-all" && m === "POST") {
        const t = nowText();
        await run(env, `UPDATE notifications SET read_at=COALESCE(read_at, ?) WHERE created_at <= ?`, t, t);
        await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES ('notif_cleared_at', ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`, t, t);
        return ok({});
      }
      if (id === "read-all" && m === "POST") { await run(env, `UPDATE notifications SET read_at=? WHERE read_at IS NULL`, nowText()); return ok({}); }
      if (id && b === "dismiss" && m === "POST") {   /* the little x on one notification: hidden, row kept (digest dedupe) */
        const dj = await one(env, `SELECT value FROM crm_settings WHERE key='notif_dismissed'`).catch(() => null); let gone = []; try { gone = JSON.parse((dj && dj.value) || "[]"); } catch {}
        gone = [id, ...gone.filter((x) => x !== id)].slice(0, 400); const t = nowText();
        await run(env, `UPDATE notifications SET read_at=COALESCE(read_at, ?) WHERE id=?`, t, id);
        await run(env, `INSERT INTO crm_settings (key, value, updated_at) VALUES ('notif_dismissed', ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`, JSON.stringify(gone), t);
        return ok({});
      }
      if (id && b === "read" && m === "POST") { await run(env, `UPDATE notifications SET read_at=COALESCE(read_at, ?) WHERE id=?`, nowText(), id); return ok({}); }
    }
    if (a === "catalog" && m === "GET") return ok(buildCatalog());
    if (a === "notify-prefs") { if (m === "GET") return ok({ prefs: await getPrefs(env) }); if (m === "PUT" || m === "PATCH") return ok({ prefs: await setPrefs(env, body) }); }
    if (a === "emails" && m === "GET") return ok({ emails: await all(env, `SELECT id, to_email, kind, subject, status, error, created_at FROM email_log ORDER BY id DESC LIMIT 200`) });
    return fail(404, "not_found");
  } catch (e) {
    if (e && e.code && !String(e.code).startsWith("SQLITE")) return fail(e.status || 400, e.code, e.message);
    console.error("CRM API error", e);
    return fail(500, "server_error", "Something went wrong. Please try again.");
  }
}
