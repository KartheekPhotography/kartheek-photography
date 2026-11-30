/* CRM core helpers: ids, dates, money maths and shared lookups. Pure functions where possible. */

export const nowText = () => new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
export const uid = () => crypto.randomUUID();
export const int = (v, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };
export const text = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
export const isoDate = (v) => { const s = String(v ?? "").trim().slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; };

/* Today in India (UTC+5:30) as YYYY-MM-DD, and as DDMM for invoice numbers */
export function istParts(date = new Date()) {
  const d = new Date(date.getTime() + 5.5 * 3600 * 1000);
  const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, "0"), dd = String(d.getUTCDate()).padStart(2, "0");
  return { ymd: `${y}-${m}-${dd}`, ddmm: dd + m };
}
export const addDays = (ymd, n) => { const d = new Date(ymd + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export const COST_COMPONENTS = [
  ["albums", "Albums"], ["primary_team", "Primary Team"], ["secondary_team", "Secondary Team"],
  ["travelling", "Travelling"], ["live", "Live"], ["led_screens", "LED Screens"], ["editing", "Editing"],
];
export const LEAD_STATUSES = ["New", "Contacted", "Follow-up", "Negotiation", "Booked", "Lost", "Not Interested"];

export function isValidEmail(v) {
  const s = String(v || "").trim().toLowerCase();
  if (s.length > 254) return false;
  return /^(?!\.)(?!.*\.\.)[a-z0-9._%+-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(s);
}

/* Spread received money across milestones in order, so each shows paid / still due. */
export function allocateMilestones(milestones, totalPaid) {
  let pool = Math.max(0, int(totalPaid));
  return milestones.map((m) => {
    const amount = Math.max(0, int(m.amount));
    const paid = Math.min(pool, amount);
    pool -= paid;
    return { ...m, amount, paid, due: amount - paid, state: paid >= amount && amount > 0 ? "paid" : paid > 0 ? "part" : "open" };
  });
}

/* Quotation maths: subtotal from lines, flat or percent discount, total. */
export function priceQuote(lines, discountType, discountValue) {
  const subtotal = lines.reduce((s, l) => s + Math.max(0, int(l.amount)), 0);
  let amount = 0;
  const v = Math.max(0, int(discountValue));
  if (discountType === "flat") amount = Math.min(v, subtotal);
  else if (discountType === "percent") amount = Math.min(subtotal, Math.round(subtotal * Math.min(v, 100) / 100));
  return { subtotal, discount_amount: amount, total: subtotal - amount, discount_type: amount ? discountType : "none", discount_value: amount ? v : 0 };
}

/* One booking's money summary from already-loaded rows. */
export function bookingMoney(booking, payments, costs) {
  const total = int(booking.agreed_total);
  const paid = payments.reduce((s, p) => s + int(p.amount), 0);
  const cost = costs.reduce((s, c) => s + (c.actual_amount === null || c.actual_amount === undefined ? int(c.planned_amount) : int(c.actual_amount)), 0);
  const profit = total - cost;
  return { total, paid, due: Math.max(0, total - paid), cost, profit, margin: total > 0 ? Math.round(profit / total * 100) : 0 };
}

export async function audit(env, action, entity, entityId, detail = {}) {
  try {
    await env.DB.prepare(`INSERT INTO audit_log (actor, action, entity, entity_id, detail_json) VALUES ('owner', ?, ?, ?, ?)`)
      .bind(action, entity, String(entityId ?? ""), JSON.stringify(detail)).run();
  } catch (e) { console.error("audit failed", e); }
}

export async function getSettings(env) {
  const rows = await env.DB.prepare(`SELECT key, value FROM crm_settings`).all().catch(() => ({ results: [] }));
  const s = {};
  for (const r of rows.results || []) s[r.key] = r.value;
  return { upi_id: s.upi_id || "", bank_details: s.bank_details || "", payment_note: s.payment_note || "" };
}

/* Allocate the next invoice number: KP + DDMM + "-" + two-digit sequence for that day. */
export async function nextInvoiceNumber(env, ymdDdmm) {
  const row = await env.DB.prepare(
    `INSERT INTO invoice_counters (day, last_seq) VALUES (?, 1)
     ON CONFLICT(day) DO UPDATE SET last_seq = last_seq + 1 RETURNING last_seq`
  ).bind(ymdDdmm).first();
  return `KP${ymdDdmm}-${String(row.last_seq).padStart(2, "0")}`;
}

/* Delete a client and everything the CRM holds for them (manual delete, spec D4). */
export async function purgeClient(env, clientId, { withLead = true } = {}) {
  const client = await env.DB.prepare(`SELECT * FROM clients WHERE id=?`).bind(clientId).first();
  if (!client) return null;
  const bookings = (await env.DB.prepare(`SELECT id FROM bookings WHERE client_id=?`).bind(clientId).all()).results || [];
  const counts = { bookings: bookings.length };
  const stmts = [];
  for (const b of bookings) {
    for (const t of ["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables"])
      stmts.push(env.DB.prepare(`DELETE FROM ${t} WHERE booking_id=?`).bind(b.id));
    stmts.push(env.DB.prepare(`DELETE FROM invoices WHERE booking_id=?`).bind(b.id));
    stmts.push(env.DB.prepare(`DELETE FROM crm_quotes WHERE booking_id=?`).bind(b.id));
    stmts.push(env.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='booking' AND entity_id=?`).bind(b.id));
    stmts.push(env.DB.prepare(`DELETE FROM bookings WHERE id=?`).bind(b.id));
  }
  stmts.push(env.DB.prepare(`DELETE FROM invoices WHERE client_id=?`).bind(clientId));
  stmts.push(env.DB.prepare(`DELETE FROM crm_quotes WHERE client_id=?`).bind(clientId));
  stmts.push(env.DB.prepare(`DELETE FROM crm_notes WHERE entity_type='client' AND entity_id=?`).bind(clientId));
  stmts.push(env.DB.prepare(`DELETE FROM clients WHERE id=?`).bind(clientId));
  if (withLead && client.source_session_id) {
    const sid = client.source_session_id;
    stmts.push(env.DB.prepare(`DELETE FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id=?)`).bind(sid));
    stmts.push(env.DB.prepare(`DELETE FROM quotes WHERE session_id=?`).bind(sid));
    stmts.push(env.DB.prepare(`DELETE FROM quote_session_events WHERE session_id=?`).bind(sid));
    stmts.push(env.DB.prepare(`DELETE FROM quote_sessions WHERE session_id=?`).bind(sid));
    stmts.push(env.DB.prepare(`DELETE FROM lead_crm WHERE session_id=?`).bind(sid));
  }
  await env.DB.batch(stmts);
  return { client, counts };
}
