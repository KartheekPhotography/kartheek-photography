/* Shoot countdown: one alert per booking every morning from 7 days before its first event until its last event.
   Run: node tests/shoot-countdown.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { runReminders } from "../functions/_lib/notify.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db };
let n = 0; const ok = (name, c, info = "") => { assert.ok(c, name + " " + info); n++; console.log("ok -", name); };
const ist = (ymd, h) => new Date(new Date(ymd + "T00:00:00Z").getTime() + (h * 60 - 330) * 60000);   /* h o'clock India time */
const q = (sql, ...b) => db.prepare(sql).bind(...b).run();
await q(`INSERT INTO clients (id, name) VALUES ('c1','Ramya'), ('c2','Sai Kiran'), ('c3','Old Couple')`);
await q(`INSERT INTO bookings (id, client_id, title) VALUES ('b1','c1','Ramya wedding'), ('b2','c2','Sai wedding')`);
await q(`INSERT INTO bookings (id, client_id, title, status) VALUES ('b3','c3','Cancelled one','cancelled')`);
await q(`INSERT INTO booking_events (id, booking_id, title, event_date, sort_order) VALUES
  ('e1','b1','Haldi','2026-12-26',1), ('e2','b1','Wedding','2026-12-27',2), ('e3','b1','Reception','2026-12-29',3),
  ('e4','b2','Wedding','2026-12-24',1), ('e5','b3','Wedding','2026-12-23',1)`);
await q(`INSERT INTO booking_events (id, booking_id, title, event_date, status) VALUES ('e6','b2','Engagement','2026-12-22','cancelled')`);
const sent = async (ymd) => (await db.prepare(`SELECT title, body, url FROM notifications WHERE kind='countdown' AND dedupe_key LIKE ? ORDER BY title`).bind("%:" + ymd).all()).results;

await runReminders(env, ist("2026-12-18", 10));
ok("8 days before Ramya's Haldi: no Ramya alert", !(await sent("2026-12-18")).some((x) => x.title.startsWith("Ramya")));
await runReminders(env, ist("2026-12-19", 8));
ok("before 9 AM: nothing", (await sent("2026-12-19")).length === 0);
await runReminders(env, ist("2026-12-19", 9));
let s = await sent("2026-12-19");
ok("7 days before: Ramya's Haldi only", s.length === 2 && s[0].title === "Ramya: Haldi in 7 days (26 Dec)" && s[0].body === "Haldi in 7 days (26 Dec)", JSON.stringify(s));
ok("separate alert per booking, opens that booking", s[1].title.startsWith("Sai Kiran: Wedding in 5 days") && s[0].url === "/crm/#/bookings/b1" && s[1].url === "/crm/#/bookings/b2");
await runReminders(env, ist("2026-12-19", 10));
ok("only once a day", (await sent("2026-12-19")).length === 2);
await runReminders(env, ist("2026-12-22", 9));
s = await sent("2026-12-22");
ok("all of Ramya's events in one line", s[0].body === "Haldi in 4 days (26 Dec) · Wedding in 5 days (27 Dec) · Reception in 7 days (29 Dec)", s[0].body);
ok("cancelled booking and cancelled event skipped", s.length === 2 && !s.some((x) => /Old Couple|Engagement/.test(x.title + x.body)));
await runReminders(env, ist("2026-12-26", 9));
s = await sent("2026-12-26");
ok("on the day: today / tomorrow", s.length === 1 && s[0].title === "Ramya: Haldi today" && s[0].body === "Haldi today · Wedding tomorrow · Reception in 3 days (29 Dec)", JSON.stringify(s));
await q(`UPDATE booking_events SET status='done' WHERE id='e1'`);
await runReminders(env, ist("2026-12-27", 9));
s = await sent("2026-12-27");
ok("done event drops off", s[0].title === "Ramya: Wedding today" && s[0].body === "Wedding today · Reception in 2 days (29 Dec)", JSON.stringify(s));
await runReminders(env, ist("2026-12-29", 9)); ok("last event day", (await sent("2026-12-29"))[0].title === "Ramya: Reception today");
await runReminders(env, ist("2026-12-30", 9)); ok("after the last event: stops", (await sent("2026-12-30")).length === 0);
/* a booking added later in the day still gets today's alert */
await q(`INSERT INTO clients (id, name) VALUES ('c4','Late Couple')`); await q(`INSERT INTO bookings (id, client_id, title) VALUES ('b4','c4','x')`);
await q(`INSERT INTO booking_events (id, booking_id, title, event_date) VALUES ('e7','b4','Wedding','2027-01-03')`);
await runReminders(env, ist("2026-12-30", 15)); s = await sent("2026-12-30");
ok("booking added at 2 PM alerted by 3 PM", s.length === 1 && s[0].title === "Late Couple: Wedding in 4 days (3 Jan)", JSON.stringify(s));
/* a single event: the second line gives where and when instead of repeating the title */
await q(`UPDATE booking_events SET venue='Sri Convention', city='Vijayawada', start_time='7:30 AM' WHERE id='e7'`);
await runReminders(env, ist("2026-12-31", 9)); s = await sent("2026-12-31");
ok("one event: body shows venue and time", s[0].title === "Late Couple: Wedding in 3 days (3 Jan)" && s[0].body === "Wedding · Sri Convention · 7:30 AM", JSON.stringify(s));
console.log(`${n} checks. PASS shoot countdown`);

/* the 9 AM "Today on your list" no longer repeats shoots (they have their own alert) – unless the countdown switch is off */
{
  const { setPrefs } = await import("../functions/_lib/notify.js");
  await q(`INSERT INTO booking_events (id, booking_id, title, event_date) VALUES ('e8','b4','Haldi','2027-01-02')`);
  await runReminders(env, ist("2027-01-02", 9));
  let d = await db.prepare(`SELECT body FROM notifications WHERE kind='digest' AND dedupe_key='digest:2027-01-02'`).first();
  ok("digest has no shoot line while countdown is on", !d || !/shoot/.test(d.body), d && d.body);
  await setPrefs(env, { countdown: false });
  await runReminders(env, ist("2027-01-03", 9));
  d = await db.prepare(`SELECT body FROM notifications WHERE kind='digest' AND dedupe_key='digest:2027-01-03'`).first();
  ok("countdown off: shoot goes back into the digest", d && /1 shoot today \(Late Couple\)/.test(d.body), d && d.body);
  ok("countdown off: no countdown alert", (await sent("2027-01-03")).length === 0);
  console.log(`${n} checks. PASS digest without shoots`);
}
