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
  /* Expenses actually paid out, and what is left of the profit after receiving payments and paying expenses. */
  const costOf = (c) => (c.actual_amount === null || c.actual_amount === undefined ? int(c.planned_amount) : int(c.actual_amount));
  const expensesPaid = costs.reduce((s, c) => s + int(c.paid_amount), 0);
  const expensesPending = costs.reduce((s, c) => s + Math.max(0, costOf(c) - int(c.paid_amount)), 0);
  return { total, paid, due: Math.max(0, total - paid), cost, profit, margin: total > 0 ? Math.round(profit / total * 100) : 0, expensesPaid, expensesPending, profitLeft: profit - (paid - expensesPaid) };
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
  return { upi_id: s.upi_id || "", phonepe: s.phonepe || "", bank_details: s.bank_details || "", payment_note: s.payment_note || "" };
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

/* ------------------------------------------------------------------ */
/* Recycle bin: snapshot rows -> delete from live tables -> restore     */
/* ------------------------------------------------------------------ */
const RESTORE_ORDER = ["quote_sessions", "quotes", "quote_revisions", "quote_session_events", "lead_crm", "clients", "bookings", "crm_quotes", "booking_events", "booking_costs", "payment_milestones", "payments", "invoices", "deliverables", "crm_notes"];
const BK = `SELECT id FROM bookings WHERE client_id=?`;
const clientParts = (cid) => [
  { t: "clients", w: "id=?", b: [cid] }, { t: "bookings", w: "client_id=?", b: [cid] },
  ...["booking_events", "booking_costs", "payment_milestones", "payments", "deliverables"].map((t) => ({ t, w: `booking_id IN (${BK})`, b: [cid] })),
  { t: "invoices", w: `client_id=? OR booking_id IN (${BK})`, b: [cid, cid] }, { t: "crm_quotes", w: `client_id=? OR booking_id IN (${BK})`, b: [cid, cid] },
  { t: "crm_notes", w: `(entity_type='booking' AND entity_id IN (${BK})) OR (entity_type='client' AND entity_id=?)`, b: [cid, cid] },
];
const leadParts = (sid) => [
  { t: "quote_sessions", w: "session_id=?", b: [sid] }, { t: "quotes", w: "session_id=?", b: [sid] },
  { t: "quote_revisions", w: "quote_id IN (SELECT id FROM quotes WHERE session_id=?)", b: [sid] },
  { t: "quote_session_events", w: "session_id=?", b: [sid] }, { t: "lead_crm", w: "session_id=?", b: [sid] },
];
async function collect(env, parts) {
  const data = {}; let n = 0;
  /* all the reads in one trip to the database instead of one trip per table (much faster on the live site) */
  const res = await env.DB.batch(parts.map((p) => env.DB.prepare(`SELECT * FROM ${p.t} WHERE ${p.w}`).bind(...p.b)));
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], rows = res[i]?.results || [];
    if (rows.length) { data[p.t] = [...(data[p.t] || []), ...rows.filter((r) => !(data[p.t] || []).some((x) => JSON.stringify(x) === JSON.stringify(r)))]; n += rows.length; }
  }
  return { data, n };
}
export async function toBin(env, kind, label, sub, parts) {
  const { data, n } = await collect(env, parts);
  const id = uid();
  try {
    await env.DB.prepare(`INSERT INTO recycle_bin (id, kind, label, sub, item_count, data, deleted_at) VALUES (?,?,?,?,?,?,?)`).bind(id, kind, label || "Untitled", sub || "", n, JSON.stringify(data), nowText()).run();
  } catch (e) { throw Object.assign(new Error("Recycle bin is not set up yet. Run: npx wrangler d1 migrations apply kartheek-quotes --remote"), { code: "bin_not_ready", status: 500 }); }
  return id;
}
const money = (n) => "₹" + Math.round(n || 0).toLocaleString("en-IN");
export async function binClient(env, clientId, { withLead = true } = {}) {
  const c = await env.DB.prepare(`SELECT * FROM clients WHERE id=?`).bind(clientId).first(); if (!c) return null;
  const bk = (await env.DB.prepare(`SELECT agreed_total FROM bookings WHERE client_id=?`).bind(clientId).all()).results || [];
  const parts = [...clientParts(clientId), ...(withLead && c.source_session_id ? leadParts(c.source_session_id) : [])];
  const id = await toBin(env, "couple", c.name + (c.partner_name ? " & " + c.partner_name : ""), `${bk.length} booking${bk.length === 1 ? "" : "s"} · ${money(bk.reduce((s, b) => s + b.agreed_total, 0))}`, parts);
  const r = await purgeClient(env, clientId, { withLead }); return { binId: id, ...r };
}
export async function binLead(env, sid) {
  const s = await env.DB.prepare(`SELECT customer_name, customer_phone FROM quote_sessions WHERE session_id=?`).bind(sid).first();
  const clients = (await env.DB.prepare(`SELECT id FROM clients WHERE source_session_id=?`).bind(sid).all()).results || [];
  const parts = [...leadParts(sid), ...clients.flatMap((c) => clientParts(c.id))];
  const id = await toBin(env, "lead", s?.customer_name || "Unnamed lead", `${s?.customer_phone || ""}${clients.length ? " · booked couple" : ""}`.trim(), parts);
  for (const c of clients) await purgeClient(env, c.id, { withLead: false });
  const st = [`DELETE FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id=?)`, `DELETE FROM quotes WHERE session_id=?`, `DELETE FROM quote_session_events WHERE session_id=?`, `DELETE FROM quote_sessions WHERE session_id=?`, `DELETE FROM lead_crm WHERE session_id=?`];
  await env.DB.batch(st.map((q) => env.DB.prepare(q).bind(sid)));
  return id;
}
export async function binSimple(env, kind, table, rowId, label, sub) {
  const row = await env.DB.prepare(`SELECT id FROM ${table} WHERE id=?`).bind(rowId).first(); if (!row) return null;
  const id = await toBin(env, kind, label, sub, [{ t: table, w: "id=?", b: [rowId] }]);
  await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(rowId).run(); return id;
}
export async function restoreBin(env, binId) {
  const item = await env.DB.prepare(`SELECT * FROM recycle_bin WHERE id=?`).bind(binId).first(); if (!item) return null;
  const data = JSON.parse(item.data), st = [];
  for (const t of RESTORE_ORDER) for (const row of data[t] || []) {
    const cols = Object.keys(row);
    st.push(env.DB.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...cols.map((c) => row[c])));
  }
  st.push(env.DB.prepare(`DELETE FROM recycle_bin WHERE id=?`).bind(binId));
  for (let i = 0; i < st.length; i += 80) await env.DB.batch(st.slice(i, i + 80));
  return item;
}
