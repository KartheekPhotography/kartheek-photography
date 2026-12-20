/* CRM Leads API - GET /api/crm/leads, PATCH /api/crm/leads/:sessionId, DELETE /api/crm/leads/:sessionId */
import { json, recordAudit } from "../../_lib/db.js";
import { binLead } from "../../_lib/crm-core.js";
import { bookFromSession } from "../../_lib/crm-api.js";
import { syncInBackground } from "../../_lib/meta-capi.js";
import { fresh } from "../../_lib/fresh-db.js";

export const onRequestGet = fresh(async function ({ request, env }) {
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
  const size = Math.min(100, Math.max(1, parseInt(url.searchParams.get("size") || "25")));
  const q = url.searchParams.get("q") || "";
  const status = url.searchParams.get("status") || "";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const sort = url.searchParams.get("sort") || "quotation_created";
  const order = url.searchParams.get("order") || "DESC";
  const offset = (page - 1) * size;

  try {
    // Build where clause
    const conditions = [];
    const params = [];

    if (q) {
      conditions.push(`(
        qs.customer_name LIKE ? OR
        qs.customer_phone LIKE ? OR
        qs.customer_email LIKE ? OR
        qs.event_location LIKE ? OR
        qs.session_id LIKE ?
      )`);
      const searchTerm = `%${q}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (status) {
      conditions.push(`lc.lead_status = ?`);
      params.push(status);
    }

    if (from) {
      conditions.push(`qs.first_seen_at >= ?`);
      params.push(from + " 00:00:00");
    }

    if (to) {
      conditions.push(`qs.first_seen_at <= ?`);
      params.push(to + " 23:59:59");
    }

    const whereClause = conditions.length ? "WHERE " + conditions.join(" AND ") : "";

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM quote_sessions qs
      LEFT JOIN lead_crm lc ON qs.session_id = lc.session_id
      ${whereClause}`;
    const totalResult = await env.DB.prepare(countQuery).bind(...params).first();
    const total = totalResult?.total || 0;

    // Get paginated results
    const dataQuery = `SELECT
      qs.session_id, qs.customer_name, qs.customer_phone, qs.customer_email, qs.event_location,
      qs.first_seen_at as quotation_created, qs.last_activity_at,
      qs.quote_count, qs.build_count, qs.download_count, qs.inactivity_count,
      qs.quote_ids_json,
      lc.lead_status, lc.next_follow_up, lc.next_contact_date, lc.last_contacted_date,
      lc.follow_up_count, lc.follow_up_notes, lc.booking_value, lc.lost_reason,
      (SELECT CAST(json_extract(q.quote_json, '$.total') AS REAL) FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as latest_quotation_value,
      (SELECT q.event_date FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as event_date,
      (SELECT json_extract(q.quote_json, '$.budget') FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as budget_range
    FROM quote_sessions qs
    LEFT JOIN lead_crm lc ON qs.session_id = lc.session_id
    ${whereClause}
    ORDER BY ${sort === 'quotation_created' ? 'qs.first_seen_at' : sort} ${order}
    LIMIT ? OFFSET ?`;

    params.push(size, offset);
    const results = await env.DB.prepare(dataQuery).bind(...params).all();

    return json(200, {
      success: true,
      leads: results.results || [],
      total,
      page,
      size,
      totalPages: Math.ceil(total / size),
    });
  } catch (error) {
    console.error("Leads GET error:", error);
    return json(500, { success: false, code: "leads_failed" });
  }
});

export const onRequestPatch = fresh(async function (context) {
  const { request, env, params } = context;
  const sessionId = params.sessionId;
  if (!sessionId) return json(400, { success: false, code: "missing_session_id" });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }

  const allowedFields = [
    'lead_status', 'next_follow_up', 'next_contact_date', 'last_contacted_date',
    'follow_up_count', 'follow_up_notes', 'booking_value', 'lost_reason', 'client_id', 'interest', 'interest_note', 'lead_source', 'channel'
  ];
  /* Where a lead you added yourself came from (Instagram / WhatsApp / Call / Referral): can be corrected; website leads stay Website.
     The "Enquiry – …" line in the notes follows the change. */
  let chNote = null;
  if ("channel" in body) {
    const CH = { instagram: "Instagram", whatsapp: "WhatsApp", call: "Call", referral: "Referral", inperson: "Met in person" };
    if (!String(sessionId).startsWith("m-") || !CH[body.channel]) return json(400, { success: false, code: "bad_channel", message: "Only leads you added yourself can change where they came from." });
    const cur = await env.DB.prepare(`SELECT channel, follow_up_notes FROM lead_crm WHERE session_id = ?`).bind(sessionId).first();
    if (cur?.follow_up_notes && CH[cur.channel]) chNote = String(cur.follow_up_notes).replace("Enquiry – " + CH[cur.channel], "Enquiry – " + CH[body.channel]);
    if (chNote !== null && !("follow_up_notes" in body)) body.follow_up_notes = chNote;
  }
  if ("lead_source" in body) { const v = body.lead_source; body.lead_source = (v === "" || v == null) ? null : String(v).slice(0, 60); }
  if ("interest" in body) { const v = body.interest; if (v === "" || v == null) body.interest = null; else if (!["Hot", "Warm", "Cold"].includes(v)) return json(400, { success: false, code: "bad_interest" }); }
  if (typeof body.interest_note === "string") body.interest_note = body.interest_note.slice(0, 200);
  // A closed lead (Booked / Lost / Not Interested) has no follow-ups to do: clear its dates.
  if (["Booked", "Lost", "Not Interested"].includes(body.lead_status)) { body.next_follow_up = null; body.next_contact_date = null; }
  const updates = [];
  const values = [];

  for (const [key, value] of Object.entries(body)) {
    if (allowedFields.includes(key) && value !== undefined) {
      updates.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (!updates.length) return json(400, { success: false, code: "no_valid_fields" });

  updates.push("updated_at = ?");
  values.push(new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, ""));
  values.push(sessionId);

  try {
    // Create the manual CRM row on first edit; quote_sessions remains the source of enquiry data.
    await env.DB.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status) VALUES (?, 'New')`).bind(sessionId).run();
    const prevRow = body.lead_status !== undefined ? await env.DB.prepare(`SELECT lead_status, client_id FROM lead_crm WHERE session_id = ?`).bind(sessionId).first() : null;
    await env.DB.prepare(`UPDATE lead_crm SET ${updates.join(", ")} WHERE session_id = ?`).bind(...values).run();
    await recordAudit(env, "owner", "update_lead", "lead", sessionId, { fields: Object.keys(body) });
    // Moving a lead OUT of Booked cancels its booking, so it leaves Bookings (Active) and the dashboard; nothing is deleted (see Bookings > Cancelled).
    if (prevRow && prevRow.lead_status === "Booked" && body.lead_status && body.lead_status !== "Booked") {
      const cid = prevRow.client_id || (await env.DB.prepare(`SELECT id FROM clients WHERE source_session_id = ?`).bind(sessionId).first())?.id;
      if (cid) await env.DB.prepare(`UPDATE bookings SET status='cancelled', updated_at=? WHERE client_id=? AND status IN ('booked','in_progress')`).bind(new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, ""), cid).run();
    }
    // Booked means booked: make sure the couple has a booking (timeline, costs, payments, deliverables).
    let booking_id = null, choice = null;
    if (body.lead_status === "Booked") {
      try { const r = await bookFromSession(env, sessionId); booking_id = r.booking_id || null; if (r.choice) choice = r; if (r.error) console.error("auto-book failed:", r.error); } catch (e) { console.error("auto-book failed:", e); }
    }
    if (body.lead_status === "Negotiation" || body.lead_status === "Booked" || body.follow_up_notes !== undefined) syncInBackground(context, { force: true });   /* also when a reply is logged in the notes */   /* Meta ads */
    return json(200, { success: true, booking_id, ...(choice ? { choice: true, existing: choice.existing } : {}) });
  } catch (error) {
    console.error("Leads PATCH error:", error);
    const missing = /no such column|interest|lead_source/i.test(String(error && error.message));
    const needs = missing && (body.interest !== undefined || body.lead_source !== undefined);
    return json(500, { success: false, code: needs ? "migration_needed" : "update_failed", message: needs ? "Apply the database migrations (npx.cmd wrangler d1 migrations apply kartheek-quotes --remote)" : undefined });
  }
});

export const onRequestDelete = fresh(async function ({ request, env, params }) {
  const sessionId = params.sessionId;
  if (!sessionId) return json(400, { success: false, code: "missing_session_id" });

  try {
    // Get counts for audit log
    const counts = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) as c FROM quotes WHERE session_id = ?`).bind(sessionId).first(),
      env.DB.prepare(`SELECT COUNT(*) as c FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id = ?)`).bind(sessionId).first(),
      env.DB.prepare(`SELECT COUNT(*) as c FROM quote_session_events WHERE session_id = ?`).bind(sessionId).first(),
      env.DB.prepare(`SELECT COUNT(*) as c FROM lead_crm WHERE session_id = ?`).bind(sessionId).first(),
    ]);

    // Move the enquiry (and any couple booked from it) to the recycle bin, then remove it from the live tables
    const binId = await binLead(env, sessionId);

    await recordAudit(env, "owner", "delete_lead", "lead", sessionId, {
      quotesDeleted: counts[0]?.c || 0,
      revisionsDeleted: counts[1]?.c || 0,
      eventsDeleted: counts[2]?.c || 0,
      leadCrmDeleted: counts[3]?.c || 0, binId,
    });

    return json(200, { success: true });
  } catch (error) {
    console.error("Leads DELETE error:", error);
    return json(500, { success: false, code: error.code || "delete_failed", message: error.message });
  }
});