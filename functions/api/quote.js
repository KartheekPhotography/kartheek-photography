const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});
const asText = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
const FAR_FUTURE = '9999-12-31 00:00:00';

async function hashToken(token) {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function safeJson(value, max = 50000) {
  const s = JSON.stringify(value);
  if (!s || s.length > max) throw new Error("payload_too_large");
  return s;
}
function deadlineMs() { return Date.now() + 10 * 60 * 1000; }

function isValidEmail(v) {
  const EMAIL_RE = /^(?!\.)(?!.*\.\.)[a-z0-9._%+-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
  v = String(v || '').trim().toLowerCase();
  return v.length <= 254 && EMAIL_RE.test(v);
}

import { notifyNewLead, notifySubmitted, notifyBackOnline } from "../_lib/notify.js";
import { findLeadToJoin, changeNote, todayLabel } from "../_lib/lead-match.js";
import { recordWebsiteLead } from "../_lib/meta-capi.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  /* Owner notifications run in the background and can never affect the visitor's quotation. */
  const bg = (p) => { try { const q = Promise.resolve(p).catch(() => {}); if (typeof context.waitUntil === "function") context.waitUntil(q); } catch {} };
  if (!env.DB) return json(503, { success: false, code: "d1_not_configured", message: "Quotation storage is not connected yet." });
  try {
    const body = await request.json();
    const action = body.action || "save";
    const client = body.client || {};
    const name = asText(client.name, 120);
    /* same cleanup as the form (js/quote-pricing.js normalizeMobile): +91 / 0 / 0091 in front → the 10-digit number */
    const phone = ((v) => { const d = String(v || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "0") return d.slice(1); if (d.length === 12 && d.startsWith("91")) return d.slice(2);
      if (d.length === 13 && (d.startsWith("091") || d.startsWith("910"))) return d.slice(3); if (d.length === 14 && d.startsWith("0091")) return d.slice(4); return d.length === 10 ? d : asText(v, 30); })(asText(client.phone, 30));
    const city = asText(client.city, 160);
    const email = asText(client.email, 254).toLowerCase();
    const eventDate = asText(body.eventDate, 30);
    const comments = asText(body.comments, 3000);
    let sessionId = asText(body.sessionId, 80);
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(sessionId)) {
      return json(400, { success: false, code: "invalid_session", message: "Session reference is missing. Please refresh and try again." });
    }
    if (!name || !phone || !city || !eventDate) {
      return json(400, { success: false, code: "invalid_customer", message: "Please provide your name, contact number, location and event date." });
    }
    if (email && !isValidEmail(email)) {
      return json(400, { success: false, code: "invalid_email", message: "Please enter a valid email address, for example name@gmail.com." });
    }
    if (!body.selection || !body.quote || !Array.isArray(body.quote.lines) || !Number.isFinite(body.quote.total)) {
      return json(400, { success: false, code: "invalid_quote", message: "Quotation details are incomplete." });
    }
    // Planned budget travels inside the quote; anything other than the form choices is dropped.
    if ("budget" in body.quote && !["1-1.5", "1.5-2", "2-2.5", "2.5-3", "3+", "undecided"].includes(body.quote.budget)) delete body.quote.budget;
    const selectionJson = safeJson(body.selection);
    const quoteJson = safeJson(body.quote);
    const now = new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");

    if (action === "create") {
      let wasNew = !(await env.DB.prepare(`SELECT 1 AS x FROM quote_sessions WHERE session_id=?`).bind(sessionId).first());
      /* A browser we haven't seen: is this a couple we already have (same phone or email)? Then it joins their lead. */
      let joined = null, note = "";
      if (wasNew) {
        try {
          joined = await findLeadToJoin(env, phone, email, sessionId);
          if (joined) {
            const prev = await env.DB.prepare(`SELECT customer_name, customer_phone, customer_email, event_location, event_date, json_extract(quote_json,'$.total') AS total
              FROM quotes WHERE session_id=? ORDER BY updated_at DESC LIMIT 1`).bind(joined.session_id).first();
            const changes = changeNote(prev || joined, { name, phone, email, city, eventDate, total: body.quote.total });
            const reopened = ["Lost", "Not Interested"].includes(joined.lead_status);
            note = `${todayLabel()}: Built again from another browser${reopened ? ` (came back after ${joined.lead_status} – reopened as New)` : ""}${changes ? " – " + changes : " – nothing changed"}`;
            sessionId = joined.session_id; wasNew = false;
            await env.DB.prepare(`INSERT INTO lead_crm (session_id, lead_status, follow_up_notes, updated_at) VALUES (?, 'New', ?, ?)
              ON CONFLICT(session_id) DO UPDATE SET follow_up_notes = ? || CASE WHEN COALESCE(lead_crm.follow_up_notes,'')='' THEN '' ELSE char(10) || lead_crm.follow_up_notes END,
                lead_status = CASE WHEN lead_crm.lead_status IN ('Lost','Not Interested') THEN 'New' ELSE lead_crm.lead_status END,
                lost_reason = CASE WHEN lead_crm.lead_status IN ('Lost','Not Interested') THEN NULL ELSE lead_crm.lost_reason END,
                updated_at = ?`).bind(sessionId, note, now, note, now).run();
          }
        } catch (e) { console.error("lead match failed", e); joined = null; }
      }
      const id = crypto.randomUUID();
      const token = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("");
      const tokenHash = await hashToken(token);
      await env.DB.prepare(`INSERT INTO quotes
        (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, comments,
         selection_json, quote_json, revision, status, created_at, updated_at, expires_at, last_activity_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'generated', ?, ?, ?, ?)`)
        .bind(id, tokenHash, sessionId, name, phone, email || null, city, eventDate, comments, selectionJson, quoteJson, now, now, FAR_FUTURE, now).run();
      await env.DB.prepare(`INSERT INTO quote_revisions (quote_id, revision, selection_json, quote_json, created_at) VALUES (?, 1, ?, ?, ?)`)
        .bind(id, selectionJson, quoteJson, now).run();
      await env.DB.prepare(`INSERT INTO quote_sessions
        (session_id, customer_name, customer_phone, customer_email, event_location, first_seen_at, last_activity_at,
         quote_count, build_count, quote_ids_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET customer_name=excluded.customer_name,
          customer_phone=excluded.customer_phone, customer_email=excluded.customer_email, event_location=excluded.event_location,
          last_activity_at=excluded.last_activity_at, quote_count=quote_sessions.quote_count+1,
          build_count=quote_sessions.build_count+1,
          quote_ids_json=CASE WHEN EXISTS (SELECT 1 FROM json_each(quote_sessions.quote_ids_json) WHERE value=?)
            THEN quote_sessions.quote_ids_json ELSE json_insert(quote_sessions.quote_ids_json, '$[#]', ?) END,
          updated_at=excluded.updated_at`)
        .bind(sessionId, name, phone, email || null, city, now, now, JSON.stringify([id]), now, id, id).run();
      await env.DB.prepare(`INSERT INTO quote_session_events (session_id, quote_id, event_type, revision, amount, created_at)
        VALUES (?, ?, 'build', 1, ?, ?)`).bind(sessionId, id, Math.round(body.quote.total), now).run();
      bg(wasNew ? notifyNewLead(env, { sessionId, name, phone, city, eventDate, total: body.quote.total }) : notifyBackOnline(env, sessionId));
      /* Meta ads: remember where this new couple came from and tell Meta about the lead (background, can never block the quote) */
      if (wasNew && !joined) bg(recordWebsiteLead(env, { sessionId, name, phone, email, city, attr: body.attr,
        ip: request.headers.get("CF-Connecting-IP") || "", ua: request.headers.get("User-Agent") || "" }));
      /* returning: the browser should use this lead's session from now on, and not count as a new lead for Meta */
      return json(200, { success: true, id, token, sessionId, revision: 1, status: "generated", inactivityDeadline: deadlineMs(), ...(joined ? { returning: true } : {}) });
    }

    if (!["save", "submit"].includes(action)) return json(400, { success: false, code: "invalid_action" });
    const id = asText(body.id, 80), token = asText(body.token, 128);
    if (!id || !token) return json(400, { success: false, code: "missing_access" });
    const tokenHash = await hashToken(token);
    const existing = await env.DB.prepare(`SELECT id, access_token_hash, session_id, revision, status,
        customer_name, customer_phone, customer_email, event_location, event_date, comments,
        selection_json, quote_json, inactivity_email_sent_at
      FROM quotes WHERE id = ? AND expires_at > datetime('now')`)
      .bind(id).first();
    if (!existing || existing.access_token_hash !== tokenHash) return json(404, { success: false, code: "quote_not_found" });
    /* The quote's token proves it belongs to this visitor. Its session can differ when the quote joined an existing lead
       (same couple from another browser), so the quote's own session is the one used from here on. */
    sessionId = existing.session_id;

    const changed =
      existing.customer_name !== name ||
      existing.customer_phone !== phone ||
      existing.customer_email !== (email || null) ||
      existing.event_location !== city ||
      existing.event_date !== eventDate ||
      (existing.comments || "") !== comments ||
      existing.selection_json !== selectionJson ||
      existing.quote_json !== quoteJson;

    const status = action === "submit" ? "submitted" : existing.status;
    let revision = existing.revision;

    if (changed) {
      revision += 1;
      await env.DB.prepare(`UPDATE quotes SET customer_name=?, customer_phone=?, customer_email=?, event_location=?, event_date=?, comments=?,
          selection_json=?, quote_json=?, revision=?, status=?, updated_at=?, last_activity_at=?,
          expires_at=?, inactivity_email_claimed_at=CASE WHEN inactivity_email_sent_at IS NULL THEN NULL ELSE inactivity_email_claimed_at END,
          second_email_claimed_at=CASE WHEN second_email_sent_at IS NULL THEN NULL ELSE second_email_claimed_at END
        WHERE id=?`)
        .bind(name, phone, email || null, city, eventDate, comments, selectionJson, quoteJson, revision, status, now, now, FAR_FUTURE, id).run();
      await env.DB.prepare(`INSERT INTO quote_revisions (quote_id, revision, selection_json, quote_json, created_at) VALUES (?, ?, ?, ?, ?)`)
        .bind(id, revision, selectionJson, quoteJson, now).run();
    } else {
      // A successful Build resets inactivity even when the selection did not change.
      await env.DB.prepare(`UPDATE quotes SET status=?, updated_at=?, last_activity_at=?,
          expires_at=?, inactivity_email_claimed_at=CASE WHEN inactivity_email_sent_at IS NULL THEN NULL ELSE inactivity_email_claimed_at END,
          second_email_claimed_at=CASE WHEN second_email_sent_at IS NULL THEN NULL ELSE second_email_claimed_at END
        WHERE id=?`)
        .bind(status, now, now, FAR_FUTURE, id).run();
    }

    await env.DB.prepare(`UPDATE quote_sessions SET customer_name=?, customer_phone=?, customer_email=?, event_location=?,
        last_activity_at=?, build_count=build_count+?, download_count=download_count+?,
        updated_at=? WHERE session_id=?`)
      .bind(name, phone, email || null, city, now, action === "save" ? 1 : 0, action === "submit" ? 1 : 0, now, sessionId).run();
    await env.DB.prepare(`INSERT INTO quote_session_events (session_id, quote_id, event_type, revision, amount, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(sessionId, id, action === "submit" ? "download" : "build", revision, Math.round(body.quote.total), now).run();

    if (action === "submit") bg(notifySubmitted(env, { sessionId, quoteId: id, revision, name, total: body.quote.total }));
    else bg(notifyBackOnline(env, sessionId));
    return json(200, {
      success: true, id, sessionId, revision, status, unchanged: !changed,
      inactivityDeadline: action === "submit" ? null : deadlineMs()
    });
  } catch (error) {
    console.error("Quote storage error:", error);
    return json(500, { success: false, code: error.message === "payload_too_large" ? "payload_too_large" : "storage_failed", message: "We couldn't save your quotation. Please try again." });
  }
}