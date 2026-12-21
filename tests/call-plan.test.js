/* Dashboard "Call today" scoring. Run: node tests/call-plan.test.js */
import assert from "node:assert/strict";
import { scoreLead, callPlan } from "../crm/js/studio/call-plan.js";

const T = "2026-12-22";
const base = { session_id: "x", lead_status: "Follow-up", first_seen_at: "2026-12-10 10:00:00", event_date: "2027-02-20", latest_quotation_value: 0 };
let n = 0; const ok = (name, fn) => { fn(); n++; console.log("ok -", name); };

ok("met in person + negotiation + budget fit is a call", () => {
  const r = scoreLead({ ...base, lead_status: "Negotiation", follow_up_notes: "19 Dec: Met in person", budget_range: "2.5-3", latest_quotation_value: 280000, download_count: 1 }, T);
  assert.equal(r.call, true); assert.ok(r.score >= 10); assert.match(r.why.join(" "), /Met 19 Dec/);
});
ok("tapping Call (no conversation) is ignored", () => {
  const a = scoreLead({ ...base, follow_up_notes: "20 Dec: Call – Called\n19 Dec: Note – Spoke / replied" }, T);
  assert.equal(a.lastTalk, Math.round(Date.parse("2026-12-19T00:00:00Z") / 864e5));
});
ok("rests for 2 days after a conversation, then shows again", () => {
  const l = { ...base, lead_status: "Negotiation", follow_up_notes: "21 Dec: Met in person", download_count: 1 };
  assert.equal(scoreLead(l, T).call, false); assert.equal(scoreLead(l, T).resting, true);
  assert.equal(scoreLead(l, "2026-12-23").call, true);
});
ok("drops off 10 days after the last conversation", () => {
  const l = { ...base, lead_status: "Negotiation", follow_up_notes: "10 Dec: Met in person", download_count: 1 };
  assert.equal(scoreLead(l, "2026-12-20").call, true);
  assert.equal(scoreLead(l, "2026-12-21").call, false);
});
ok("wedding date passed -> close", () => assert.equal(scoreLead({ ...base, event_date: "2026-12-19" }, T).close, "Wedding date has passed"));
ok("3 unanswered follow-ups -> close; a reply in between resets", () => {
  assert.equal(scoreLead({ ...base, follow_up_notes: "18 Dec: WhatsApp – Follow-up 3 (final)\n16 Dec: WhatsApp – Follow-up 2\n14 Dec: WhatsApp – Follow-up 1" }, T).close, "No reply to 3 messages");
  assert.equal(scoreLead({ ...base, follow_up_notes: "18 Dec: WhatsApp – Follow-up 3 (final)\n16 Dec: WhatsApp – Follow-up 2\n15 Dec: Note – Spoke / replied\n14 Dec: WhatsApp – Follow-up 1" }, T).close, null);
});
ok("a new enquiry with a wedding in 10 days is not closed, but no call until they respond", () => {
  const r = scoreLead({ ...base, first_seen_at: "2026-12-20 10:00:00", event_date: "2027-01-01", download_count: 1, budget_range: "3+", latest_quotation_value: 340000, interest: "Hot" }, T);
  assert.equal(r.close, null); assert.ok(r.score >= 5); assert.equal(r.call, false);
});
ok("the new Spoke on call note counts; a WhatsApp enquiry alone does not", () => {
  const l = { ...base, lead_status: "Negotiation", download_count: 1 };
  assert.equal(scoreLead({ ...l, follow_up_notes: "19 Dec: Note – Spoke on call" }, T).call, true);
  assert.equal(scoreLead({ ...l, follow_up_notes: "19 Dec: Enquiry – WhatsApp" }, T).call, false);
});
ok("a done reminder that mentions 'spoke on call' (lowercased) is not a conversation", () => {
  const r = scoreLead({ ...base, lead_status: "Negotiation", download_count: 1, follow_up_notes: "21 Dec: Reminder done – 6 pm call · she said spoke on call with dad" }, T);
  assert.equal(r.call, false);
});
ok("booked / lost leads are skipped", () => {
  assert.equal(scoreLead({ ...base, lead_status: "Booked" }, T), null);
  assert.equal(scoreLead({ ...base, booking_id: 5 }, T), null);
});
ok("note dates in December read as last year in January", () => {
  const r = scoreLead({ ...base, first_seen_at: "2026-12-28 10:00:00", event_date: "2027-03-01", lead_status: "Negotiation", follow_up_notes: "30 Dec: Met in person" }, "2027-01-03");
  assert.equal(r.call, true);
});
ok("no limit: all strong leads listed, strongest first", () => {
  const leads = Array.from({ length: 12 }, (_, i) => ({ ...base, session_id: "s" + i, lead_status: "Negotiation", follow_up_notes: "19 Dec: Met in person", latest_quotation_value: 100000 + i * 10000, download_count: i % 2 }));
  const p = callPlan(leads, T);
  assert.equal(p.call.length, 12);
  for (let i = 1; i < p.call.length; i++) assert.ok(p.call[i - 1].score > p.call[i].score || (p.call[i - 1].score === p.call[i].score && p.call[i - 1].value >= p.call[i].value));
});
console.log(`\n${n} passed`);
