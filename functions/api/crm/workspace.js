/* Google-Sheets-style CRM workspace data. Read-only aggregation over the existing D1 records. */
import { json } from "../../_lib/db.js";
import { normPhone, normEmail } from "../../_lib/lead-match.js";
import { runWordingUpdate } from "../../_lib/wording-v2.js";
import { repairMainContacts, cleanAdPlaceholderNotes } from "../../_lib/crm-api.js";
import { syncInBackground } from "../../_lib/meta-capi.js";
import { fresh } from "../../_lib/fresh-db.js";

const LEADS_SQL = `SELECT
        qs.session_id, qs.customer_name, qs.customer_phone, qs.customer_email,
        qs.event_location, qs.first_seen_at, qs.last_activity_at,
        qs.quote_count, qs.build_count, qs.download_count, qs.inactivity_count,
        qs.quote_ids_json, lc.lead_status, lc.next_follow_up, lc.next_contact_date,
        lc.last_contacted_date, lc.follow_up_count, lc.follow_up_notes,
        lc.booking_value, lc.lost_reason, lc.client_id, lc.interest, lc.interest_note, lc.lead_source,
        (SELECT b.id FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id ORDER BY b.created_at DESC LIMIT 1) AS booking_id,
        (SELECT b.status FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id ORDER BY b.created_at DESC LIMIT 1) AS booking_status,
        (SELECT q.event_date FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS event_date,
        (SELECT b.agreed_total FROM clients c JOIN bookings b ON b.client_id=c.id WHERE c.source_session_id=qs.session_id AND b.status!='cancelled' ORDER BY b.created_at DESC LIMIT 1) AS booked_total,
        (SELECT COALESCE(fq.event_date, (SELECT MIN(e.event_date) FROM booking_events e WHERE e.booking_id=b.id AND e.status!='cancelled')) FROM clients c JOIN bookings b ON b.client_id=c.id LEFT JOIN crm_quotes fq ON fq.id=b.final_quote_id
           WHERE c.source_session_id=qs.session_id AND b.status!='cancelled' ORDER BY b.created_at DESC LIMIT 1) AS booked_date,
        (SELECT CAST(json_extract(q.quote_json,'$.total') AS REAL) FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_quotation_value,
        (SELECT q.status FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_quotation_status,
        (SELECT json_extract(q.quote_json,'$.budget') FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS budget_range,
        (SELECT q.comments FROM quotes q WHERE q.session_id=qs.session_id ORDER BY q.updated_at DESC LIMIT 1) AS latest_comments,
        (SELECT COUNT(*) FROM quote_revisions qr JOIN quotes q ON q.id=qr.quote_id WHERE q.session_id=qs.session_id) AS version_count
      FROM quote_sessions qs LEFT JOIN lead_crm lc ON lc.session_id=qs.session_id
      ORDER BY qs.first_seen_at DESC LIMIT 5000`;
const LEADS_SQL_NO_SOURCE = LEADS_SQL.replace(", lc.lead_source", "");
const LEADS_SQL_NO_INTEREST = LEADS_SQL_NO_SOURCE.replace(", lc.interest, lc.interest_note", "");

let onceDone = false;
export const onRequestGet = fresh(async function (context) {
  const { env } = context;
  syncInBackground(context);   /* Meta ads: leads that reached Negotiation / Booked (background) */
  try {
    await runWordingUpdate(env).catch((e) => console.error("wording update", e));   /* one-time: old quotations get the new wording */
    /* one-time jobs: once done here, not checked again on every load (each check was a trip to the database) */
    if (!onceDone) { await repairMainContacts(env).catch((e) => console.error("main contacts repair", e));   /* couple records follow the main number / email */
      await cleanAdPlaceholderNotes(env).catch((e) => console.error("ad note cleanup", e));   /* drop unfilled {{campaign.name}} lines */
      onceDone = true; }
    const [sessions, quotes, events, revisions, crmQuotes, contactInfo, contactRows, binned] = await Promise.all([
      env.DB.prepare(LEADS_SQL).all().catch(async (e) => {
        /* Migration 0014 (lead_source) or 0012 (interest columns) not applied yet: still return the leads, just without those fields. */
        if (/lead_source/i.test(String(e && e.message))) {
          return env.DB.prepare(LEADS_SQL_NO_SOURCE).all().catch(async (e2) => {
            if (!/interest/i.test(String(e2 && e2.message))) throw e2;
            return env.DB.prepare(LEADS_SQL_NO_INTEREST).all();
          });
        }
        if (!/interest/i.test(String(e && e.message))) throw e;
        return env.DB.prepare(LEADS_SQL_NO_INTEREST).all();
      }),
      env.DB.prepare(`SELECT id AS quote_id, session_id, customer_name, customer_phone,
        customer_email, event_location, event_date, comments, revision, status,
        created_at, updated_at, expires_at, quote_json, second_email_sent_at, last_activity_at FROM quotes
        ORDER BY updated_at DESC LIMIT 10000`).all(),
      env.DB.prepare(`SELECT id, session_id, quote_id, event_type, revision, amount, created_at
        FROM quote_session_events
        ORDER BY created_at DESC LIMIT 20000`).all(),
      /* Every saved version of every quotation (Rev 1 = what the "New Quotation" mail showed, Rev 2+ = later edits). */
      env.DB.prepare(`SELECT qr.quote_id, q.session_id, qr.revision, qr.quote_json, qr.created_at
        FROM quote_revisions qr JOIN quotes q ON q.id=qr.quote_id
        ORDER BY qr.created_at DESC, qr.revision DESC LIMIT 20000`).all().catch(() => ({ results: [] })),
      /* Quotations you edited or sent from the CRM (they continue the website's revision numbers). */
      env.DB.prepare(`SELECT id, session_id, status, event_date, lines_json, discount_amount, total, sent_at, created_at, updated_at
        FROM crm_quotes WHERE session_id IS NOT NULL AND status <> 'superseded' ORDER BY created_at ASC LIMIT 5000`).all().catch(() => ({ results: [] })),
      /* Where each enquiry came from and the number / email to use (migration 0015; empty until it is applied). */
      env.DB.prepare(`SELECT session_id, channel, main_phone, main_email FROM lead_crm`).all().catch((e) => { console.error("workspace contacts", e); return { results: [] }; }),
      /* Added numbers / emails, read plainly and matched in code (Dec 2026): the earlier version with sub-queries
         could fail as a whole on the live database, and then every lead fell back to its first number. */
      env.DB.prepare(`SELECT session_id, kind, value, name, removed_at, created_at FROM lead_contacts`).all().catch((e) => { console.error("workspace lead_contacts", e); return { results: [] }; }),
      /* Deleted leads still in the Bin: a new lead with the same phone / email gets a note about it. */
      env.DB.prepare(`SELECT id, kind, label, data, deleted_at FROM recycle_bin WHERE kind IN ('lead','couple','version') ORDER BY deleted_at DESC LIMIT 2000`).all().catch(() => ({ results: [] }))
    ]);

    const quoteRows = (quotes.results || []).map(q => {
      let parsed = {};
      try { parsed = JSON.parse(q.quote_json || "{}"); } catch {}
      return { ...q, quote_total: Number(parsed.total) || 0,
        selected_services: Array.isArray(parsed.lines) ? parsed.lines.map(x => x.name).filter(Boolean).join(', ') : '' };
    });
    /* Keep the CRM in step with the mails: a revision is shown only once it has been mailed to you.
       Rev 1 = the "New Quotation" mail; later revisions appear when their "Quotation Inactive" or "Submitted" mail goes out. */
    const mailed = new Set();
    for (const e of (events.results || [])) if ((e.event_type === "inactive" || e.event_type === "download") && e.quote_id) mailed.add(e.quote_id + ":" + e.revision);
    /* Older leads: the newest revision counts as mailed when the quote was submitted, or its 10-minute / final mail went out after the last edit. */
    for (const q of quoteRows) if (q.status === "submitted" || (q.second_email_sent_at && String(q.updated_at) <= String(q.second_email_sent_at))) mailed.add(q.quote_id + ":" + q.revision);
    const have = new Set((revisions.results || []).map(r => r.quote_id + ":" + r.revision));
    const all = [...(revisions.results || [])];
    /* Older leads may have no saved history row for their newest revision: rebuild it from the quotation itself. */
    for (const q of quoteRows) if (!have.has(q.quote_id + ":" + q.revision)) all.push({ quote_id: q.quote_id, session_id: q.session_id, revision: q.revision, quote_json: q.quote_json, created_at: q.updated_at });
    /* Versions you deleted (in the Recycle bin, or deleted for good) are left out. */
    const hidden = new Set();
    for (const b of (binned.results || [])) if (b.kind === "version") { try { for (const v of JSON.parse(b.data || "{}").versions || []) hidden.add(v.quote_id + ":" + v.revision); } catch {} }
    try { for (const r of ((await env.DB.prepare(`SELECT key FROM crm_settings WHERE key LIKE 'rev_gone:%'`).all()).results || [])) hidden.add(r.key.slice(9)); } catch {}
    const hidSess = new Set(all.filter((r) => hidden.has(r.quote_id + ":" + r.revision)).map((r) => r.session_id));
    for (const l of (sessions.results || [])) if (hidSess.has(l.session_id)) l.versions_hidden = 1;
    const revs = all.filter(r => !hidden.has(r.quote_id + ":" + r.revision) && (r.revision === 1 || mailed.has(r.quote_id + ":" + r.revision)))
      .map(r => { let t = 0; try { t = Number(JSON.parse(r.quote_json || "{}").total) || 0; } catch {} return { ...r, quote_total: t }; })
      .sort((x, y) => (String(y.created_at).localeCompare(String(x.created_at))) || (y.revision - x.revision));
    /* CRM versions: counted only once you have saved a change or sent them, numbered after the website revisions of that lead. */
    /* Versions are numbered per lead (Rev 1, 2, 3 …) in the order they were built, even when they came from different browsers. */
    const webMax = {};
    for (const r of [...revs].sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)) || (x.revision - y.revision))) r.rev_no = (webMax[r.session_id] = (webMax[r.session_id] || 0) + 1);
    const qById = Object.fromEntries(quoteRows.map((q) => [q.quote_id, q]));
    for (const r of revs) { const q = qById[r.quote_id]; if (q) { r.event_location = q.event_location; r.event_date = r.event_date || q.event_date; r.customer_name = q.customer_name; } }
    const bySession = {};
    for (const c of (crmQuotes.results || [])) {
      if (!c.sent_at && String(c.updated_at || "") <= String(c.created_at || "") && !String(c.session_id).startsWith("m-")) continue;
      let j = {}; try { j = JSON.parse(c.lines_json || "{}"); } catch {}
      const n = (bySession[c.session_id] = (bySession[c.session_id] || 0) + 1);
      revs.unshift({ quote_id: c.id, session_id: c.session_id, revision: (webMax[c.session_id] || 0) + n, rev_no: (webMax[c.session_id] || 0) + n, source: "crm", crm_status: c.status === "accepted" ? "Booked" : c.sent_at ? "Sent to client" : "Edited in CRM",
        event_date: c.event_date, quote_json: JSON.stringify({ lines: j.lines || [], discount: c.discount_amount || 0, total: c.total }), quote_total: c.total, created_at: c.sent_at || c.updated_at });
    }
    revs.sort((x, y) => (String(y.created_at).localeCompare(String(x.created_at))) || (y.revision - x.revision));
    const top = {};   // newest mailed revision per session -> headline value
    for (const r of revs) { const c = top[r.session_id]; if (!c || r.created_at > c.created_at || (r.created_at === c.created_at && r.revision > c.revision)) top[r.session_id] = r; }
    /* One value and one date per lead, the same as everywhere else:
       booked -> the booking's agreed total and wedding date; otherwise your newest quotation (a CRM version's date when that is the newest). */
    for (const l of (sessions.results || [])) {
      const t = top[l.session_id];
      if (t) { l.latest_quotation_value = t.quote_total; if (t.source === "crm" && t.event_date) l.event_date = t.event_date; }
      if (l.booked_total != null) { l.latest_quotation_value = l.booked_total; if (l.booked_date) l.event_date = l.booked_date; }
    }
    /* Channel (Website unless logged by hand) and the main number / email WhatsApp and calls use. */
    const ci = Object.fromEntries((contactInfo.results || []).map((r) => [r.session_id, { ...r }]));
    const d10 = (v) => String(v || "").replace(/\D/g, "").slice(-10);
    const byS = {};
    for (const x of (contactRows.results || [])) (byS[x.session_id] = byS[x.session_id] || []).push(x);
    for (const [sid, xs] of Object.entries(byS)) {
      const c = (ci[sid] = ci[sid] || { session_id: sid });
      c.extra_contacts = xs.filter((x) => !x.removed_at).length;
      c.contact_search = xs.map((x) => `${x.value} ${x.name || ""}`).join(" ");   /* removed ones too, so old numbers still find the lead */
      const m = d10(c.main_phone);
      const hit = m && xs.filter((x) => x.kind === "phone" && !x.removed_at && x.name && d10(x.value) === m).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
      c.main_name = hit ? hit.name : "";
    }
    for (const l of (sessions.results || [])) { const c = ci[l.session_id] || {};
      l.channel = c.channel || (String(l.session_id).startsWith("m-") ? "instagram" : "website");
      l.main_phone = c.main_phone || l.customer_phone || ""; l.main_email = c.main_email || l.customer_email || ""; l.extra_contacts = +c.extra_contacts || 0; l.contact_search = c.contact_search || ""; l.main_name = c.main_name || ""; }   /* every number / email ever added (even removed ones) so search finds the lead by any of them */
    /* Returning: an older lead (not joined to this one) has the same phone or email. In the Bin: a deleted lead has it. */
    const leadsAll = sessions.results || [];
    const keyOf = (l) => [normPhone(l.customer_phone) && "p" + normPhone(l.customer_phone), normEmail(l.customer_email) && "e" + normEmail(l.customer_email)].filter(Boolean);
    const byKey = {};
    for (const l of leadsAll) for (const k of keyOf(l)) (byKey[k] = byKey[k] || []).push(l);
    for (const l of leadsAll) {
      const older = [...new Set(keyOf(l).flatMap((k) => byKey[k] || []))].filter((o) => o !== l && String(o.first_seen_at) < String(l.first_seen_at))
        .sort((a, b) => String(b.first_seen_at).localeCompare(String(a.first_seen_at)));
      if (older.length) { const o = older[0]; l.returning_of = { session_id: o.session_id, name: o.customer_name, status: o.lead_status || "New", first_seen_at: o.first_seen_at, by: normPhone(o.customer_phone) && normPhone(o.customer_phone) === normPhone(l.customer_phone) ? "number" : "email" }; }
    }
    for (const b of (binned.results || [])) {
      let d = {}; try { d = JSON.parse(b.data || "{}"); } catch {}
      for (const s of (d.quote_sessions || [])) for (const k of keyOf(s)) for (const l of (byKey[k] || [])) if (!l.bin_note) l.bin_note = { bin_id: b.id, name: s.customer_name || b.label, deleted_at: b.deleted_at };
    }
    return json(200, { success: true, generated_at: new Date().toISOString(),
      leads: sessions.results || [], quotes: quoteRows, events: events.results || [], revisions: revs });
  } catch (error) {
    console.error('CRM workspace error:', error);
    return json(500, { success: false, code: 'workspace_failed' });
  }
});
