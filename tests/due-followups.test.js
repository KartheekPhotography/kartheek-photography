/* Dashboard "Needs attention": every follow-up due today or earlier is listed (no cut-off at 8).
   Run: node tests/due-followups.test.js */
const assert = require("assert"), fs = require("fs");
const src = fs.readFileSync(__dirname + "/../crm/js/studio/v-leads.js", "utf8");
const body = src.slice(src.indexOf("function dueFollowups("), src.indexOf("const callRow = "));
const due = new Function("ymd", body + "; return dueFollowups;")(() => "2026-12-23");
const old = Array.from({ length: 12 }, (_, i) => ({ session_id: "o" + i, lead_status: "Negotiation", next_follow_up: "2026-12-0" + ((i % 9) + 1) }));
const leads = [...old, { session_id: "bhuvana", customer_name: "Bhuvana K", lead_status: "Negotiation", next_follow_up: "2026-12-23" },
  { session_id: "later", lead_status: "Negotiation", next_follow_up: "2026-12-24" }, { session_id: "lost", lead_status: "Lost", next_follow_up: "2026-12-01" },
  { session_id: "booked", lead_status: "Negotiation", booking_id: "b1", next_follow_up: "2026-12-01" }, { session_id: "nc", lead_status: "New", next_contact_date: "2026-12-22" }];
const r = due(leads, { today: "2026-12-23" }), ids = r.map((x) => x.session_id);
assert.ok(ids.includes("bhuvana"), "today's follow-up listed even with 12 older ones");
assert.strictEqual(r.length, 14, "12 overdue + today + next contact date");
assert.ok(!ids.includes("later") && !ids.includes("lost") && !ids.includes("booked"), "not due / closed / booked left out");
assert.strictEqual(ids[ids.length - 1], "bhuvana", "oldest first");
assert.ok(!/att\.slice\(0, 8\)/.test(src), "list is not cut at 8");
console.log("6 checks. PASS due follow-ups");
