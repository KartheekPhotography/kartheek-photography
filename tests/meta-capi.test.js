/* Meta Conversions API: website Lead (deduped with the Pixel), CRM QualifiedLead / Purchase, no token = nothing sent.
   Run: node tests/meta-capi.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { onRequestPost as quoteApi } from "../functions/api/quote.js";
import { onRequestPatch as patchLead } from "../functions/api/crm/leads.js";
import { syncMetaEvents, cleanAttr, sourceFor, normPhoneIN, userData, replied, qualifies, metaStatus } from "../functions/_lib/meta-capi.js";

const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const meta = [];
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u.includes("graph.facebook.com")) { meta.push({ url: u, body: JSON.parse(o.body) }); return new Response(JSON.stringify({ events_received: 1 }), { status: 200 }); }
  return new Response("{}", { status: 200 });   // emails / push
};
const env = { DB: db, RESEND_API_KEY: "test", NOTIFY_EMAIL: "k@example.com" };   // no Meta token yet
let waits = [];
const ctx = (body, headers = {}) => ({ request: new Request("https://kartheekphotography.com/api/quote", { method: "POST", headers: { "User-Agent": "Mozilla/5.0 Test", "CF-Connecting-IP": "49.36.1.2", ...headers }, body: JSON.stringify(body) }), env, waitUntil: (p) => waits.push(p) });
const settle = async () => { const w = waits; waits = []; await Promise.all(w); };
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", String(n).padStart(2), name); };
const build = async (sid, attr, { phone = "98765 43210", email = "Priya.R@Gmail.com", name = "Priya Reddy" } = {}) => {
  const r = await quoteApi(ctx({ action: "create", sessionId: sid, attr, client: { name, phone, email, city: "Vijayawada, Andhra Pradesh" }, eventDate: "2027-02-10", selection: {}, quote: { total: 150000, lines: [{ name: "Wedding", services: [], amount: 150000 }] } }));
  const j = await r.json(); await settle(); return j; };
const setting = async (k) => (await db.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(k).first())?.value;
const lc = async (sid) => db.prepare(`SELECT * FROM lead_crm WHERE session_id=?`).bind(sid).first();
const sha = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)))].map((b) => b.toString(16).padStart(2, "0")).join("");

// helpers
t("phone normalised with 91", normPhoneIN("098765 43210") === "919876543210" && normPhoneIN("+91 98765-43210") === "919876543210" && normPhoneIN("123") === "");
t("fbc built from fbclid when the cookie is missing", cleanAttr({ fbclid: "AbC", clickTs: 1700000000000 }).fbc === "fb.1.1700000000000.AbC");
t("bad values dropped", !cleanAttr({ fbc: "junk", fbp: "x", url: "https://evil.com/", eventId: "<x>" }).fbc && !cleanAttr({ url: "https://evil.com/" }).url);
const S = [[{ utm_source: "ig", utm_medium: "paid", fbclid: "x" }, "Instagram ad"], [{ utm_source: "fb", utm_medium: "paid" }, "Facebook ad"], [{ utm_source: "meta", utm_medium: "paid", app: "facebook" }, "Facebook ad"],
  [{ fbclid: "x", ref: "l.instagram.com" }, "Instagram (not ad)"], [{ fbclid: "x" }, "Instagram (not ad)"], [{ fbclid: "x", app: "facebook" }, "Facebook (not ad)"], [{ gclid: "g" }, "Google ad"],
  [{ src: "wa" }, "WhatsApp"], [{ src: "gbp" }, "Google Business Profile"], [{ ref: "android-app://com.whatsapp/" }, "WhatsApp"], [{ ref: "www.google.co.in" }, "Google search"],
  [{ ref: "android-app://com.google.android.googlequicksearchbox/" }, "Google search"], [{ app: "instagram" }, "Instagram (not ad)"], [{ ref: "m.facebook.com" }, "Facebook (not ad)"], [{}, "Website"]];
for (const [a, e] of S) t(`source ${JSON.stringify(a)} -> ${e}`, sourceFor(a) === e, sourceFor(a));
const u = await userData({ name: "Priya Reddy", phone: "9876543210", email: " Priya.R@Gmail.com ", city: "Vijayawada, AP", sessionId: "S1" });
t("user data hashed the way Meta wants", u.em[0] === await sha("priya.r@gmail.com") && u.ph[0] === await sha("919876543210") && u.fn[0] === await sha("priya") && u.ln[0] === await sha("reddy") && u.ct[0] === await sha("vijayawada") && u.country[0] === await sha("in"));

// 0. a lead with no source info still gets "Website"
await build("SES-META0000", {}, { phone: "9000000009", email: "w@x.com" }).catch(() => null);
t("lead with no source info -> Website", (await lc("SES-META0000"))?.lead_source === "Website");
// 1. no token: lead recorded, source filled, nothing sent, quote works as before
const ad = { fbclid: "IwAR123", utm_source: "meta", utm_medium: "paid", utm_campaign: "Wedding Reel - TS & AP - Rs300", utm_content: "Wedding reel - Get Quote", fbp: "fb.1.1765700000000.123456789", eventId: "lead-abc12345", metaLead: true, landing: "https://kartheekphotography.com/?fbclid=IwAR123" };
let r = await build("SES-META0001", ad);
t("quote still saves normally", r.success === true && !!r.id);
const rec = JSON.parse(await setting("meta_lead:SES-META0001") || "{}");
t("visit recorded (fbc, fbp, ip, browser, event id)", rec.fbc?.endsWith(".IwAR123") && rec.fbp === ad.fbp && rec.ip === "49.36.1.2" && rec.ua === "Mozilla/5.0 Test" && rec.eventId === "lead-abc12345", rec);
let L = await lc("SES-META0001");
t("CRM Source set to Instagram ad, with the ad name in the notes", L.lead_source === "Instagram ad" && /Came from ad – Wedding Reel - TS & AP - Rs300 › Wedding reel - Get Quote/.test(L.follow_up_notes) && L.lead_status === "New", L);
t("no token -> nothing sent to Meta", meta.length === 0);

// 2. token added later: the waiting Lead goes out on the next sync, with the browser's event id
env.META_CAPI_TOKEN = "TESTTOKEN";
await syncMetaEvents(env, { force: true });
t("Lead sent once the token exists", meta.length === 1 && meta[0].body.data[0].event_name === "Lead", meta);
const ev = meta[0].body.data[0];
t("Lead uses the same event_id as the Pixel (no double count)", ev.event_id === "lead-abc12345" && ev.action_source === "website");
t("Lead carries fbc / fbp / ip / browser + hashed contact", ev.user_data.fbc.endsWith("IwAR123") && ev.user_data.fbp === ad.fbp && ev.user_data.client_ip_address === "49.36.1.2" && ev.user_data.em[0] === await sha("priya.r@gmail.com") && !JSON.stringify(ev).includes("Priya"), ev.user_data);
t("token goes to the right dataset", meta[0].url.includes("/1053838895753149/events") && meta[0].url.includes("access_token=TESTTOKEN"));
await syncMetaEvents(env, { force: true });
t("Lead never sent twice", meta.filter((m) => m.body.data[0].event_name === "Lead").length === 1);

// 3. a new lead with the token: sent straight away
r = await build("SES-META0002", { ...ad, eventId: "lead-def67890" }, { phone: "9000000002", email: "b@x.com" });
t("new lead with token -> Lead sent immediately", meta.length === 2 && meta[1].body.data[0].event_id === "lead-def67890");

// 4. a couple the browser already counted (metaLead false) -> no Lead event, but CRM events still work
r = await build("SES-META0003", { ...ad, eventId: "lead-ghi00000", metaLead: false }, { phone: "9000000003", email: "c@x.com" });
t("already-counted couple -> no Lead", meta.length === 2);

// 5. same couple from another browser (joins their lead) -> nothing new recorded or sent
r = await build("SES-META0004", { ...ad, eventId: "lead-jkl00000" }, { phone: "9000000002", email: "b@x.com" });
t("same couple, another browser -> joins, no second Lead", r.returning === true && meta.length === 2 && !(await setting("meta_lead:SES-META0004")));

// 6. CRM: Negotiation -> QualifiedLead
const patch = async (sid, body) => { const w = []; const res = await patchLead({ request: new Request("https://crm/x", { method: "PATCH", body: JSON.stringify(body) }), env, params: { sessionId: sid }, waitUntil: (p) => w.push(p) }); await Promise.all(w); return res.json(); };
await patch("SES-META0001", { lead_status: "Negotiation" });
let q = meta.filter((m) => m.body.data[0].event_name === "QualifiedLead");
t("Negotiation -> QualifiedLead sent (system_generated, stable id)", q.length === 1 && q[0].body.data[0].action_source === "system_generated" && q[0].body.data[0].event_id === "qualifiedlead-SES-META0001", q);
await patch("SES-META0001", { lead_status: "Negotiation" });
t("moving again does not resend", meta.filter((m) => m.body.data[0].event_name === "QualifiedLead").length === 1);

// 7. Booked -> Purchase with the booking value; a lead booked directly also gets QualifiedLead
await patch("SES-META0001", { lead_status: "Booked", booking_value: 185000 });
let p = meta.filter((m) => m.body.data[0].event_name === "Purchase");
t("Booked -> Purchase with INR value", p.length === 1 && p[0].body.data[0].custom_data.currency === "INR" && p[0].body.data[0].custom_data.value > 0, p.map((x) => x.body.data[0].custom_data));
await patch("SES-META0002", { lead_status: "Booked", booking_value: 120000 });
t("straight to Booked -> both QualifiedLead and Purchase", meta.some((m) => m.body.data[0].event_id === "qualifiedlead-SES-META0002") && meta.some((m) => m.body.data[0].event_id === "purchase-SES-META0002"));

// 8. Meta down: marker removed, retried on the next sync
const realFetch = globalThis.fetch; let fail = true;
globalThis.fetch = async (u, o) => (String(u).includes("graph.facebook.com") && fail ? new Response(JSON.stringify({ error: { message: "down" } }), { status: 500 }) : realFetch(u, o));
await patch("SES-META0003", { lead_status: "Negotiation" });
t("Meta error -> not marked as sent", !(await setting("meta_sent:SES-META0003:QualifiedLead")));
fail = false; await syncMetaEvents(env, { force: true });
t("retried and sent next time", meta.some((m) => m.body.data[0].event_id === "qualifiedlead-SES-META0003"));

// 8b. a quotation sent from the CRM moves the lead to Negotiation, but Meta waits for a real reply
t("quote sent only -> not a good lead yet", replied("20 Dec: Quotation v1 sent on WhatsApp – ₹1,60,000") === false && replied("20 Dec: Quotation v2 sent by email – ₹1,60,000") === false);
t("Spoke / replied, call or meeting after the quote -> good lead", replied("21 Dec: Note – Spoke / replied\n20 Dec: Quotation v1 sent on WhatsApp – ₹1") && replied("21 Dec: Note – Spoke on call\n20 Dec: Quotation v1 sent by email – ₹1") && replied("21 Dec: Met in person\n20 Dec: Quotation v1 sent on WhatsApp – ₹1"));
t("moved to Negotiation by hand (no quote sent from the CRM) -> good lead, as before", replied("") && replied("18 Dec: WhatsApp – Follow-up 1"));

t("a tap on the number (Call – Called) after a quote is not a reply", replied("21 Dec: Call – Called\n20 Dec: Quotation v1 sent by email – ₹1") === false);

t("asking for the advance (Confirm your date) is not a reply; the first payment (Booked) is", replied("21 Dec: WhatsApp – Confirm your date (advance)\n20 Dec: Quotation v1 sent on WhatsApp – ₹1") === false);

// 8c. check page: Meta's reply is kept for each event
{ const st = await metaStatus(env); const one = st.leads.find((x) => x.session_id === "SES-META0001");
  t("check page shows token, sent events and Meta's reply", st.token === true && one && one.sent.QualifiedLead && one.meta_reply.QualifiedLead && one.meta_reply.QualifiedLead.ok === true, one); }

// 8d. Booked from the status list: the booking is made automatically and Purchase carries its value (never ₹0)
await patch("SES-META0003", { lead_status: "Booked" });
{ const pu = meta.filter((m) => m.body.data[0].event_id === "purchase-SES-META0003");
  t("Booked from the list -> one Purchase with a value above 0", pu.length === 1 && pu[0].body.data[0].custom_data.value > 0, pu.map((x) => x.body.data[0].custom_data)); }
// a Booked lead whose value is missing waits (the guard), then sends once the value is there
await db.prepare(`UPDATE lead_crm SET lead_status='Booked', booking_value=NULL WHERE session_id='SES-META0002'`).run();
await db.prepare(`DELETE FROM crm_settings WHERE key='meta_sent:SES-META0002:Purchase'`).run();
const pb = meta.length; await syncMetaEvents(env, { force: true });
t("no value -> no Purchase (no ₹0 sale)", !meta.slice(pb).some((m) => m.body.data[0].event_name === "Purchase"));
await db.prepare(`UPDATE lead_crm SET booking_value=120000 WHERE session_id='SES-META0002'`).run(); await syncMetaEvents(env, { force: true });
t("value back -> Purchase sent", meta.slice(pb).some((m) => m.body.data[0].event_id === "purchase-SES-META0002" && m.body.data[0].custom_data.value === 120000));

// 8e. spoke on a call / met, then moved back to Follow-up: still a good lead; Lost / Not Interested never
t("spoke on call, now Follow-up -> qualifies", qualifies("Follow-up", "21 Dec: WhatsApp – Follow-up 1\n19 Dec: Note – Spoke on call") === true);
t("met in person, now Contacted -> qualifies", qualifies("Contacted", "20 Dec: Met in person") === true);
t("old Spoke / replied, now Follow-up -> qualifies", qualifies("Follow-up", "19 Dec: Note – Spoke / replied") === true);
t("only WhatsApp follow-ups -> not yet", qualifies("Follow-up", "19 Dec: WhatsApp – Follow-up 1\n18 Dec: WhatsApp – Quote received") === false);
t("number tapped only (Call – Called) -> not yet", qualifies("Follow-up", "19 Dec: Call – Called") === false);
t("done reminder with lowercased words -> not yet", qualifies("Follow-up", "21 Dec: Reminder done – 6 pm call · she said spoke on call") === false);
t("spoke but Lost / Not Interested -> no", qualifies("Lost", "19 Dec: Note – Spoke on call") === false && qualifies("Not Interested", "19 Dec: Met in person") === false);
t("Booked -> yes", qualifies("Booked", "") === true);
await build("SES-META0005", { ...ad, eventId: "lead-mno00000" }, { phone: "9000000005", email: "e5@x.com" });
await patch("SES-META0005", { lead_status: "Follow-up", follow_up_notes: "21 Dec: WhatsApp – Follow-up 1\n19 Dec: Note – Spoke on call" });
await syncMetaEvents(env, { force: true });
t("Follow-up lead you spoke to -> QualifiedLead sent", meta.some((m) => m.body.data[0].event_id === "qualifiedlead-SES-META0005"));

// 9. leads without a website visit (manual enquiries) are left alone
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, first_seen_at, last_activity_at, updated_at) VALUES ('MANUAL-1','X','9111111111',datetime('now'),datetime('now'),datetime('now'))`).run().catch(() => {});
await db.prepare(`INSERT INTO lead_crm (session_id, lead_status) VALUES ('MANUAL-1','Booked')`).run().catch(() => {});
const before = meta.length; await syncMetaEvents(env, { force: true });
t("manual leads are not sent", meta.length === before);

console.log(`\nAll ${n} Meta Conversions API tests passed`);

/* Dec 2026: unfilled Meta names like {{campaign.name}} are ignored, and old lines are cleaned once */
{
  const { cleanAttr } = await import("../functions/_lib/meta-capi.js");
  const a = cleanAttr({ utm_source: "ig", utm_medium: "paid", utm_campaign: "{{campaign.name}}", utm_content: "{{ad.name}}" });
  t("unfilled {{…}} names dropped", !a.utm_campaign && !a.utm_content && a.utm_source === "ig");
  const b = cleanAttr({ utm_campaign: "Dec leads", utm_content: "Reel 2" });
  t("real names kept", b.utm_campaign === "Dec leads" && b.utm_content === "Reel 2");
}
