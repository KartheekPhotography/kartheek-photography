/* Booking cost components (Dec 2026): new bookings start without Live streaming and LED screens; a removed component goes to the
   Recycle bin, is not added back by itself, and can be restored or added again. Run: node tests/booking-costs.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname); const env = { DB: db };
const call = async (m, path, body) => { const r = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method: m, headers: { "X-CRM": "1" }, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("/") } }); return { status: r.status, ...(await r.json()) }; };
let n = 0; const ok = (name, c, info = "") => { assert.ok(c, name + " " + info); n++; console.log("ok -", name); };
await db.prepare(`INSERT INTO clients (id,name) VALUES ('c','Divya')`).run(); await db.prepare(`INSERT INTO bookings (id,client_id,title,agreed_total) VALUES ('b','c','x',210000)`).run();
let d = await call("GET", "bookings/b"); let comps = d.costs.map((c) => c.component);
ok("new booking: defaults without live streaming and LED screens", comps.join() === "albums,primary_team,secondary_team,travelling,editing", comps.join());
const alb = d.costs.find((c) => c.component === "albums");
await call("PATCH", `bookings/b/costs/${alb.id}`, { planned_amount: 20000, paid_amount: 5000 });
let r = await call("DELETE", `bookings/b/costs/${alb.id}`); ok("remove a component", r.status === 200, JSON.stringify(r));
d = await call("GET", "bookings/b"); ok("not added back on reload", !d.costs.some((c) => c.component === "albums"));
ok("expenses recalculated without it", d.money.expensesPaid === 0, JSON.stringify(d.money));
const bin = await call("GET", "bin"); const it = bin.items.find((i) => i.kind === "cost"); ok("it is in the Recycle bin", it && /Divya · Albums/.test(it.label), JSON.stringify(bin.items));
r = await call("POST", "bin/restore", { ids: [it.id] }); assert.equal(r.status, 200, JSON.stringify(r)); d = await call("GET", "bookings/b");
const back = d.costs.find((c) => c.component === "albums"); ok("restore brings it back with its amounts", back && back.planned_amount === 20000 && back.paid_amount === 5000, JSON.stringify(back));
r = await call("POST", "bookings/b/costs", { component: "led_screens", planned_amount: 15000 }); d = await call("GET", "bookings/b");
ok("LED screens can be added when needed", d.costs.some((c) => c.component === "led_screens" && c.planned_amount === 15000));
for (const c of d.costs) await call("DELETE", `bookings/b/costs/${c.id}`);
d = await call("GET", "bookings/b"); ok("removing every component leaves it empty (defaults not re-added)", d.costs.length === 0, d.costs.map((c) => c.component).join());
await db.prepare(`INSERT INTO bookings (id,client_id,title,agreed_total) VALUES ('old','c','y',1)`).run();
for (const [k, l] of [["albums", "Albums"], ["live", "Live"], ["led_screens", "LED Screens"]]) await db.prepare(`INSERT INTO booking_costs (id,booking_id,component,label,planned_amount) VALUES (?,?,?,?,0)`).bind("o" + k, "old", k, l).run();
d = await call("GET", "bookings/old"); ok("existing booking keeps its rows as they are", d.costs.map((c) => c.component).join() === "albums,live,led_screens", d.costs.map((c) => c.component).join());
console.log(`${n} checks. PASS booking costs`);
