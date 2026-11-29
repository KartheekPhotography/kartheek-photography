const json = (status, data) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" }
});

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json(503, { success: false, code: "d1_not_configured" });
  if (!env.CRM_SYNC_TOKEN) return json(503, { success: false, code: "crm_sync_not_configured" });

  const authorization = request.headers.get("Authorization") || "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!supplied || supplied !== env.CRM_SYNC_TOKEN) {
    return json(401, { success: false, code: "unauthorized" });
  }

  try {
    const [sessions, quotes, events] = await Promise.all([
      env.DB.prepare(`SELECT session_id, customer_name, customer_phone, customer_email, event_location,
          first_seen_at, last_activity_at, quote_count, build_count, download_count,
          inactivity_count, quote_ids_json, created_at, updated_at
        FROM quote_sessions
        WHERE last_activity_at > datetime('now', '-90 days')
        ORDER BY last_activity_at DESC LIMIT 5000`).all(),
      env.DB.prepare(`SELECT id, session_id, customer_name, customer_phone, customer_email, event_location,
          event_date, comments, revision, status, created_at, updated_at, expires_at, quote_json
        FROM quotes
        WHERE expires_at > datetime('now')
        ORDER BY updated_at DESC LIMIT 10000`).all(),
      env.DB.prepare(`SELECT id, session_id, quote_id, event_type, revision, amount, created_at
        FROM quote_session_events
        WHERE session_id IN (SELECT session_id FROM quote_sessions WHERE last_activity_at > datetime('now', '-90 days'))
        ORDER BY created_at DESC LIMIT 20000`).all()
    ]);

    const quoteRows = (quotes.results || []).map(row => {
      let quote = {};
      try { quote = JSON.parse(row.quote_json || "{}"); } catch { /* preserve record with blank total */ }
      return {
        quote_id: row.id,
        session_id: row.session_id || "",
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        customer_email: row.customer_email,
        event_location: row.event_location,
        event_date: row.event_date,
        comments: row.comments || "",
        revision: row.revision,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        expires_at: row.expires_at,
        quote_total: Number.isFinite(Number(quote.total)) ? Number(quote.total) : "",
        items: Array.isArray(quote.lines) ? quote.lines.map(line => line.name).filter(Boolean).join(", ") : ""
      };
    });

    return json(200, {
      success: true,
      generated_at: new Date().toISOString(),
      retention_days: 999999, // effectively infinite now
      sessions: sessions.results || [],
      quotes: quoteRows,
      events: events.results || []
    });
  } catch (error) {
    console.error("CRM export failed:", error);
    return json(500, { success: false, code: "crm_export_failed" });
  }
}