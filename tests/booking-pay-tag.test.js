/* Bookings list payment tag: overdue stages (date passed, not fully paid) or the next stage due within 7 days.
   Run: node tests/booking-pay-tag.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname); const env = { DB: db };
const day = (n) => new Date(Date.now() + 5.5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const q = (sql, ...b) => db.prepare(sql).bind(...b).run();
for (const [id, n] of [["a", "Late"], ["b", "Soon"], ["c", "Later"], ["d", "Paid"], ["e", "Cancelled"]]) { await q(`INSERT INTO clients (id,name) VALUES (?,?)`, "c" + id, n); await q(`INSERT INTO bookings (id,client_id,title,agreed_total,status) VALUES (?,?,?,100000,?)`, id, "c" + id, n, id === "e" ? "cancelled" : "booked"); }
const ms = (b, label, d, amt, o) => q(`INSERT INTO payment_milestones (id,booking_id,label,due_date,amount,sort_order) VALUES (?,?,?,?,?,?)`, b + label, b, label, d, amt, o);
await ms("a", "Advance", day(-10), 30000, 1); await ms("a", "Second", day(-2), 20000, 2); await ms("a", "Final", day(20), 50000, 3);
await q(`INSERT INTO payments (id,booking_id,amount,received_on) VALUES ('p1','a',10000,?)`, day(-9));
await ms("b", "Advance", day(3), 40000, 1); await ms("c", "Advance", day(15), 40000, 1);
await ms("d", "Advance", day(-5), 40000, 1); await q(`INSERT INTO payments (id,booking_id,amount,received_on) VALUES ('p2','d',40000,?)`, day(-6));
await ms("e", "Advance", day(-5), 40000, 1);
const r = await handle({ request: new Request("https://crm.test/api/crm/bookings", { headers: { "X-CRM": "1" } }), env, params: { path: ["bookings"] } });
const t = Object.fromEntries((await r.json()).bookings.map((b) => [b.client_name, b.pay_tag]));
assert.deepEqual(t.Late, { kind: "late", amount: 40000, days: 10 }, "both overdue stages minus what was paid");
assert.deepEqual(t.Soon, { kind: "soon", amount: 40000, days: 3 });
assert.equal(t.Later, null, "more than 7 days away: no tag"); assert.equal(t.Paid, null, "paid: no tag"); assert.equal(t.Cancelled, null, "cancelled: no tag");
console.log("5 checks. PASS booking pay tag");
