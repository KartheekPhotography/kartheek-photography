/* CRM quotation editing: catalogue of remaining events, custom event, description edits, PDF, email, and the CRM revision in the lead. Run: node tests/quote-edit.test.mjs */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { onRequestGet as workspace } from "../functions/api/crm/workspace.js";
import { readFileSync } from "node:fs";

const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const sent = []; globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return new Response(JSON.stringify({ id: "re" + sent.length }), { status: 200 }); };
const env = { DB: db, RESEND_API_KEY: "t" };
const call = async (method, path, body) => { const res = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("?")[0].split("/") } });
  return res.headers.get("Content-Type") === "application/pdf" ? { status: res.status, pdf: new Uint8Array(await res.arrayBuffer()) } : { status: res.status, ...(await res.json()) }; };

/* catalogue: events the client did not pick */
const cat = (await call("GET", "catalog")); const items = cat.items;
const taken = (item, ls) => ls.some((l) => (l.key && l.key === item.key) || String(l.name || "").toLowerCase().startsWith(item.base.toLowerCase()));
const suggestInstallments = async (ls) => { const has = (k) => ls.some((l) => l.key === k || String(l.name || "").toLowerCase().startsWith(k.replace("prewedding", "pre-wedding"))); return has("wedding") ? cat.installments.base + cat.installments.extras.filter(has).length : null; };
const ramya = [{ key: "pellikuthuru", name: "Pellikuthuru", amount: 15000 }, { key: "haldi_bride", name: "Bride Haldi", amount: 20000 }, { key: "wedding", name: "Wedding", amount: 70000 }, { key: "reception", name: "Reception - 4 persons", amount: 35000 }];
const left = items.filter((i) => !taken(i, ramya)).map((i) => i.name + "|" + i.label);
assert.ok(!left.some((x) => /^Wedding|^Pellikuthuru|^Bride Haldi|^Reception/.test(x)), "chosen events are not offered again");
for (const n of ["Engagement - Essential|Essential", "Sangeeth|Full Coverage · 4-member team", "Mehandi|Essential Coverage", "Albums|2 albums", "Pre-Wedding|Photos"]) assert.ok(left.includes(n), n + " offered");
const eng = items.find((i) => i.key === "engagement" && i.label === "Essential"); assert.equal(eng.amount, 20000); assert.ok(eng.services.length === 3 && /hybrid style/.test(eng.services[0]));

/* a website lead, then the CRM quotation */
const quote = { total: 140000, lines: ramya.map((l) => ({ ...l, services: ["Traditional Photography & Videography"] })) };
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('sess-R','Ramya','9123570900','ramya@example.com','Vijayawada')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, revision, status)
  VALUES ('qR','h','sess-R','Ramya','9123570900','ramya@example.com','Vijayawada','2027-02-24','{}',?, '9999-12-31 00:00:00',1,'submitted')`).bind(JSON.stringify(quote)).run();
await db.prepare(`INSERT INTO quote_revisions (quote_id, revision, selection_json, quote_json) VALUES ('qR',1,'{}',?)`).bind(JSON.stringify(quote)).run();
let r = await call("POST", "quotes", { session_id: "sess-R" }); const id = r.id; assert.ok(id);
const ws = async () => (await (await workspace({ env })).json()).revisions.filter((x) => x.session_id === "sess-R");
assert.deepEqual((await ws()).map((x) => x.revision), [1], "an untouched CRM draft is not a revision");
assert.equal((await call("GET", "quotes/" + id)).quote.terms.length, 4, "a CRM quotation started from a lead has its terms (the website saves none)");

/* edit: wedding for 2 persons with its own price + description, add Sangeeth from the list, add a custom post-wedding shoot */
const lines = [
  { key: "pellikuthuru", name: "Pellikuthuru", services: ["Traditional Photography & Videography"], amount: 15000 },
  { key: "wedding", name: "Wedding - 2 persons", services: ["Candid and Traditional coverage for 15 guests", "Wedding Highlights Video"], amount: 40000 },
  { key: "", name: "Post-Wedding Shoot", services: ["Outdoor couple shoot", "Edited photos"], amount: 25000 }];
await new Promise((x) => setTimeout(x, 1200));   /* timestamps are per second */
r = await call("PATCH", "quotes/" + id, { lines }); assert.equal(r.total, 80000);
r = await call("GET", "quotes/" + id); assert.deepEqual(r.quote.lines[1].services, lines[1].services); assert.equal(r.quote.lines[2].name, "Post-Wedding Shoot");
r = await call("GET", `quotes/${id}/pdf`); assert.equal(r.status, 200); assert.equal(String.fromCharCode(...r.pdf.slice(0, 4)), "%PDF");
let v = await ws(); assert.deepEqual(v.map((x) => [x.revision, x.source || "web", x.quote_total]), [[2, "crm", 80000], [1, "web", 140000]]);
assert.equal(v[0].crm_status, "Edited in CRM");

/* installments: written into the terms (added, changed, removed) */
const insts = async (n) => { await call("PATCH", "quotes/" + id, { installments: n }); const q = (await call("GET", "quotes/" + id)).quote; return [q.installments, (q.terms || []).filter((t) => /installments/i.test(t))]; };
let [n1, t1] = await insts(5); assert.equal(n1, 5); assert.equal(t1.length, 1); assert.ok(t1[0].includes("divided into 5 comfortable installments"));
[n1, t1] = await insts(6); assert.ok(t1.length === 1 && t1[0].includes("divided into 6 comfortable installments"));
[n1, t1] = await insts(null); assert.equal(n1, 4, "empty box falls back to the website rule when a Wedding is on the quotation"); assert.ok(t1[0].includes("4 comfortable"));
const allTerms = (await call("GET", "quotes/" + id)).quote.terms; assert.equal(allTerms.length, 4); assert.ok(/non-refundable advance of 10%/.test(allTerms[0]) && /Travel is included/.test(allTerms[2]) && /colour-graded/.test(allTerms[3]));
/* no wedding -> no installments term; pre-wedding photos+video -> the 2-day term */
const lone = await call("PATCH", "quotes/" + id, { lines: [{ key: "prewedding", name: "Pre-Wedding", services: ["Unlimited edited photographs", "Cinematic video song, including aerial drone shots"], amount: 50000 }], installments: null });
const q2 = (await call("GET", "quotes/" + id)).quote; assert.equal(q2.installments, null); assert.ok(!q2.terms.some((t) => /installments/i.test(t))); assert.ok(q2.terms.some((t) => /minimum of 2 days/.test(t)));
await call("PATCH", "quotes/" + id, { lines, installments: null });
await insts(6);
assert.equal(await suggestInstallments(lines), 4); assert.equal(await suggestInstallments([...lines, { key: "engagement", name: "Engagement - 2 persons" }, { key: "prewedding", name: "Pre-Wedding" }]), 6); assert.equal(await suggestInstallments([{ key: "mehandi", name: "Mehandi" }]), null);

/* email to the client -> sent, shown as the next revision */
r = await call("POST", `quotes/${id}/send`, {}); assert.equal(r.success, true, JSON.stringify(r));
v = await ws(); assert.equal(v[0].crm_status, "Sent to client"); assert.ok(JSON.stringify(sent.at(-1)).includes("6 installments"), "email says 6 installments"); assert.equal(v[0].revision, 2);
console.log("PASS quote editing (catalogue, custom event, descriptions, PDF, email, lead revision)");
