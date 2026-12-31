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
/* Dec 2026: follow-ups done (Follow-up 3), then a call or a meeting: they start again */
const done = ["24 Dec: WhatsApp – Follow-up 3 (final)", "22 Dec: WhatsApp – Follow-up 2", ...old];
t("follow-ups done, then spoke on call → After a call", nextMsg(L("Negotiation", ["25 Dec: Note – Spoke on call", ...done], 0)), "call");
t("…After a call sent → Follow-up 1 again", nextMsg(L("Negotiation", ["25 Dec: WhatsApp – After a call", "25 Dec: Note – Spoke on call", ...done], 0)), "f1");
t("…then Follow-up 1 → Follow-up 2", nextMsg(L("Follow-up", ["27 Dec: WhatsApp – Follow-up 1", "25 Dec: WhatsApp – After a call", "25 Dec: Note – Spoke on call", ...done], 1)), "f2");
t("follow-ups done, then met → Nice meeting you", nextMsg(L("Negotiation", ["25 Dec: Met in person", ...done], 0)), "met");
t("mid-sequence call still only delays (Follow-up 1 sent, spoke → Follow-up 2)", nextMsg(L("Negotiation", ["25 Dec: Note – Spoke on call", "24 Dec: WhatsApp – Follow-up 1", "22 Dec: WhatsApp – Quote received"], 1)), "f2");
t("Follow-up 3 sent, no contact since → nothing", nextMsg(L("Follow-up", done, 3)), null);
{ const b2 = src.slice(src.indexOf("const seqDone"), src.indexOf("function quickSpoke")); const seqDone = new Function(b2 + "; return seqDone;")();
  t("seqDone: after Follow-up 3", seqDone(L("Follow-up", done)), true);
  t("seqDone: mid-sequence", seqDone(L("Follow-up", old)), false);
  t("seqDone: restarted (After a call after Follow-up 3)", seqDone(L("Negotiation", ["25 Dec: WhatsApp – After a call", "25 Dec: Note – Spoke on call", ...done])), false); }
/* Dec 2026: opened from the dashboard → only Follow-up 1 / 2 / 3, by the last one sent (count only without history) */
{ const b3 = src.slice(src.indexOf("function nextFollowup"), src.indexOf("function quickSpoke")); const nextFollowup = new Function(b3 + "; return nextFollowup;")();
  t("dashboard: no history → Follow-up 1", nextFollowup(L("New", [], 0)), "f1");
  t("dashboard: Quote received sent → Follow-up 1", nextFollowup(L("Contacted", ["22 Dec: WhatsApp – Quote received"], 0)), "f1");
  t("dashboard: Follow-up 1 sent → Follow-up 2", nextFollowup(L("Follow-up", old, 1)), "f2");
  t("dashboard: Follow-up 2 sent → Follow-up 3", nextFollowup(L("Follow-up", ["24 Dec: WhatsApp – Follow-up 2", ...old], 2)), "f3");
  t("dashboard: Follow-up 3 sent, no contact since → nothing", nextFollowup(L("Follow-up", done, 3)), null);
  t("dashboard: Follow-up 3, then spoke → Follow-up 1", nextFollowup(L("Negotiation", ["25 Dec: Note – Spoke on call", ...done], 3)), "f1");
  t("dashboard: Harshith (F3, spoke, F1 sent, count 4) → Follow-up 2", nextFollowup(L("Follow-up", ["27 Dec: WhatsApp – Follow-up 1", "25 Dec: Note – Spoke on call", ...done], 4)), "f2");
  t("dashboard: met, After meeting sent → Follow-up 2", nextFollowup(L("Follow-up", ["26 Dec: WhatsApp – Follow-up after meeting", "25 Dec: WhatsApp – Nice meeting you", "25 Dec: Met in person", ...done], 1)), "f2");
  t("dashboard: met, only thank-you sent → Follow-up 1", nextFollowup(L("Negotiation", ["25 Dec: WhatsApp – Nice meeting you", "25 Dec: Met in person", ...done], 0)), "f1");
  t("dashboard: Harshith (F1, then Quote received by mistake) → Follow-up 2", nextFollowup(L("Contacted", ["29 Dec: WhatsApp – Quote received", "27 Dec: WhatsApp – Follow-up 1", "25 Dec: Note – Spoke on call", ...done], 5)), "f2");
  t("dashboard: F1, then After a call → still Follow-up 2", nextFollowup(L("Negotiation", ["28 Dec: WhatsApp – After a call", "27 Dec: WhatsApp – Follow-up 1"], 1)), "f2");
  t("dashboard: F2, they built again and you sent Quote built again → Follow-up 1", nextFollowup(L("Contacted", ["28 Dec: WhatsApp – Quote built again", "27 Dec: WhatsApp – Follow-up 2"], 0)), "f1"); }
/* Dec 2026: built again before you sent anything → still "Quote received" first */
t("built again, nothing sent yet → Quote received (first)", nextMsg(L("New", ["28 Dec: Built again from another browser"], 0)), "first");
t("built again twice, nothing sent → first", nextMsg(L("New", ["28 Dec: Built again from another browser", "28 Dec: Built again from another browser"], 0)), "first");
t("Quote received sent, then built again → Quote built again", nextMsg(L("Contacted", ["28 Dec: Built again from another browser", "27 Dec: WhatsApp – Quote received"], 0)), "again");
/* counting: Follow-up after meeting counts as a follow-up; the meeting resets the count */
assert.ok(/follow_up_count: 0,\s*\/\* the meeting is a fresh start/.test(src), "meeting resets count"); n++;
assert.ok(src.includes("/^Follow-up (\\d|after meeting)/.test(label)"), "after-meeting message is counted"); n++;
console.log(`${n} checks. PASS next message`);
