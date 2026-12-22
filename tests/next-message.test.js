/* Which WhatsApp message the CRM suggests next (nextMsg in crm/js/studio/v-leads.js), esp. for couples you met.
   Run: node tests/next-message.test.js */
const assert = require("assert"), fs = require("fs");
const src = fs.readFileSync(__dirname + "/../crm/js/studio/v-leads.js", "utf8");
const body = src.slice(src.indexOf("function nextMsg(l)"), src.indexOf("/* Spoke on call:"));
const nextMsg = new Function(body + "; return nextMsg;")();
let n = 0; const t = (name, got, want) => { assert.strictEqual(got, want, `${name}: got ${got}, want ${want}`); n++; console.log("ok -", name); };
const L = (st, notes, count = 0) => ({ lead_status: st, follow_up_count: count, follow_up_notes: notes.join("\n") });
const old = ["18 Dec: WhatsApp – Follow-up 1", "15 Dec: WhatsApp – Quote received"];
t("never met: after advance → Follow-up 1", nextMsg(L("Negotiation", ["21 Dec: WhatsApp – Confirm your date (advance)", "20 Dec: Note – Spoke on call", ...old])), "f1");
t("met, same day → Nice meeting you", nextMsg(L("Negotiation", ["21 Dec: Met in person", ...old])), "met");
t("met, thank-you sent → Follow-up after meeting", nextMsg(L("Negotiation", ["21 Dec: WhatsApp – Nice meeting you", "21 Dec: Met in person", ...old])), "metf");
t("met, then advance message (Ramya) → Follow-up after meeting", nextMsg(L("Negotiation", ["21 Dec: WhatsApp – Confirm your date (advance)", "21 Dec: Quotation v2 sent on WhatsApp – ₹2,25,000", "21 Dec: Met in person", ...old], 1)), "metf");
t("met, then a call → Follow-up after meeting", nextMsg(L("Negotiation", ["22 Dec: WhatsApp – After a call", "21 Dec: Met in person", ...old])), "metf");
t("after-meeting follow-up sent, still quiet → Follow-up 2", nextMsg(L("Negotiation", ["24 Dec: WhatsApp – Follow-up after meeting", "21 Dec: WhatsApp – Nice meeting you", "21 Dec: Met in person", ...old], 1)), "f2");
t("after-meeting follow-up sent, then advance → Follow-up 1 again", nextMsg(L("Negotiation", ["26 Dec: WhatsApp – Confirm your date (advance)", "24 Dec: WhatsApp – Follow-up after meeting", "21 Dec: Met in person", ...old], 1)), "f1");
t("Follow-up 2 → final", nextMsg(L("Follow-up", ["28 Dec: WhatsApp – Follow-up 2", "24 Dec: WhatsApp – Follow-up after meeting", "21 Dec: Met in person"], 2)), "f3");
/* counting: Follow-up after meeting counts as a follow-up; the meeting resets the count */
assert.ok(/follow_up_count: 0,\s*\/\* the meeting is a fresh start/.test(src), "meeting resets count"); n++;
assert.ok(src.includes("/^Follow-up (\\d|after meeting)/.test(label)"), "after-meeting message is counted"); n++;
console.log(`${n} checks. PASS next message`);
