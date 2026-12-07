/* Un-booking cancels the booking; booking the lead again brings the same booking back. Run: node tests/rebook.test.mjs */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { onRequestPatch as patchLead } from "../functions/api/crm/leads.js";

const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('s1','Akshay','8121000654','a@example.com','Hyderabad')`).run();
const quote = { total: 20000, lines: [{ key: "engagement", name: "Engagement", services: ["Candid"], amount: 20000 }] };
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, revision, status)
  VALUES ('q1','h','s1','Akshay','8121000654','a@example.com','Hyderabad','2027-01-31','{}',?, '9999-12-31 00:00:00',1,'submitted')`).bind(JSON.stringify(quote)).run();
const patch = async (body) => (await patchLead({ request: new Request("https://crm.test/api/crm/leads/s1", { method: "PATCH", body: JSON.stringify(body) }), env, params: { sessionId: "s1" } })).json();
const status = async () => (await db.prepare(`SELECT id, status FROM bookings`).all()).results;

/* first message: New -> Contacted */
let r = await patch({ lead_status: "Contacted", last_contacted_date: "2026-12-07" }); assert.ok(r.success);
assert.equal((await db.prepare(`SELECT lead_status FROM lead_crm WHERE session_id='s1'`).first()).lead_status, "Contacted");

r = await patch({ lead_status: "Booked" }); assert.ok(r.success && r.booking_id, JSON.stringify(r));
const id1 = r.booking_id; assert.equal((await status()).length, 1);
await db.prepare(`INSERT INTO payments (id, booking_id, amount, received_on) VALUES ('p1', ?, 5000, '2026-12-07')`).bind(id1).run().catch(() => {});

r = await patch({ lead_status: "Negotiation" }); assert.ok(r.success);
assert.deepEqual((await status()).map((x) => x.status), ["cancelled"], "un-booked: booking cancelled");

r = await patch({ lead_status: "Booked" }); assert.ok(r.success);
assert.equal(r.booking_id, id1, "same booking comes back");
assert.deepEqual((await status()).map((x) => x.status), ["booked"], "no second booking; the old one is live again");
console.log("PASS rebook");
