/* CRM Leads API - GET /api/crm/leads, PATCH /api/crm/leads/:sessionId, DELETE /api/crm/leads/:sessionId */
import { json, recordAudit } from "../../_lib/db.js";
import { purgeClient } from "../../_lib/crm-core.js";

export async function onRequestGet({ request, env }) {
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
      (SELECT q.event_date FROM quotes q WHERE q.session_id = qs.session_id ORDER BY q.updated_at DESC LIMIT 1) as event_date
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
}

export async function onRequestPatch({ request, env, params }) {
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
    'follow_up_count', 'follow_up_notes', 'booking_value', 'lost_reason', 'client_id'
  ];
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
    await env.DB.prepare(`UPDATE lead_crm SET ${updates.join(", ")} WHERE session_id = ?`).bind(...values).run();
    await recordAudit(env, "owner", "update_lead", "lead", sessionId, { fields: Object.keys(body) });
    return json(200, { success: true });
  } catch (error) {
    console.error("Leads PATCH error:", error);
    return json(500, { success: false, code: "update_failed" });
  }
}

export async function onRequestDelete({ request, env, params }) {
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

    // Remove any CRM client / booking records created from this enquiry
    const linked = await env.DB.prepare(`SELECT id FROM clients WHERE source_session_id = ?`).bind(sessionId).all();
    for (const c of linked.results || []) await purgeClient(env, c.id, { withLead: false });

    // Delete from all tables
    await env.DB.prepare(`DELETE FROM quote_revisions WHERE quote_id IN (SELECT id FROM quotes WHERE session_id = ?)`).bind(sessionId).run();
    await env.DB.prepare(`DELETE FROM quotes WHERE session_id = ?`).bind(sessionId).run();
    await env.DB.prepare(`DELETE FROM quote_session_events WHERE session_id = ?`).bind(sessionId).run();
    await env.DB.prepare(`DELETE FROM quote_sessions WHERE session_id = ?`).bind(sessionId).run();
    await env.DB.prepare(`DELETE FROM lead_crm WHERE session_id = ?`).bind(sessionId).run();

    await recordAudit(env, "owner", "delete_lead", "lead", sessionId, {
      quotesDeleted: counts[0]?.c || 0,
      revisionsDeleted: counts[1]?.c || 0,
      eventsDeleted: counts[2]?.c || 0,
      leadCrmDeleted: counts[3]?.c || 0,
    });

    return json(200, { success: true });
  } catch (error) {
    console.error("Leads DELETE error:", error);
    return json(500, { success: false, code: "delete_failed" });
  }
}