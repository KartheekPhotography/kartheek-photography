/* Payment screenshots in R2 + clean-up of files when deleted for good.  Run: node tests/payment-proofs.test.js */
import assert from "node:assert/strict";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
/* a tiny R2 stand-in */
const store = new Map();
const R2 = {
  async put(k, v, o = {}) { const b = v instanceof Uint8Array ? v : new Uint8Array(v); store.set(k, { body: b, httpMetadata: o.httpMetadata || {}, customMetadata: o.customMetadata || {}, uploaded: new Date() }); },
  async get(k) { const o = store.get(k); return o ? { body: o.body, httpMetadata: o.httpMetadata, customMetadata: o.customMetadata, arrayBuffer: async () => o.body.buffer.slice(0) } : null; },
  async delete(ks) { for (const k of [].concat(ks)) store.delete(k); },
  async list({ prefix }) { return { objects: [...store.keys()].filter((k) => k.startsWith(prefix)).map((k) => ({ key: k, size: store.get(k).body.length, uploaded: store.get(k).uploaded, customMetadata: store.get(k).customMetadata })), truncated: false }; },
};
const env = { DB: db, RESEND_API_KEY: "test", QUOTE_PDFS: R2 };
globalThis.fetch = async () => new Response("{}", { status: 200 });
const raw = (m, p, b) => handle({ request: new Request("https://crm.test/api/crm/" + p, { method: m, body: b ? JSON.stringify(b) : undefined }), env, params: { path: p.split("?")[0].split("/") } });
const call = async (m, p, b) => { const r = await raw(m, p, b); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
let n = 0; const t = (name, c, x) => { if (!c) console.log("   got:", JSON.stringify(x)); assert.ok(c, name); n++; console.log("PASS", name); };
const JPG = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString("base64");
const L = (key, name, amount) => ({ key, name, services: ["x"], amount });
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location) VALUES ('R','Ruchitha','6281645159','r@e.com','Hyderabad')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('wq1','h','R','Ruchitha','6281645159','r@e.com','Hyderabad','2027-02-10','{}',?, '9999-12-31','2026-12-08')`).bind(JSON.stringify({ total: 145000, lines: [L("wedding", "Wedding", 145000)] })).run();
await R2.put("quotes/wq1.pdf", new Uint8Array([37, 80, 68, 70]));
const bk = (await call("POST", "bookings", { session_id: "R" })).booking_id;
const p1 = (await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-09", amount: 14500, mode: "UPI" })).id;
const p2 = (await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-20", amount: 21750, mode: "Bank transfer" })).id;
// upload
let r = await call("POST", `bookings/${bk}/payments/${p1}/proofs`, { data: JPG, type: "image/jpeg", name: "upi.jpg" });
await call("POST", `bookings/${bk}/payments/${p1}/proofs`, { data: JPG, type: "image/jpeg" });
await call("POST", `bookings/${bk}/payments/${p2}/proofs`, { data: JPG, type: "image/jpeg" });
t("upload saves into R2 under payments/booking/payment/", r.success && r.key.startsWith(`payments/${bk}/${p1}/`) && store.has(r.key));
let d = await call("GET", `bookings/${bk}`);
t("booking shows its screenshots per payment", d.proofs.length === 3 && d.proofs.filter((x) => x.payment_id === p1).length === 2, d.proofs);
t("wrong type refused", (await call("POST", `bookings/${bk}/payments/${p1}/proofs`, { data: JPG, type: "application/pdf" })).code === "bad_type");
t("unknown payment refused", (await call("POST", `bookings/${bk}/payments/nope/proofs`, { data: JPG, type: "image/jpeg" })).status === 404);
// view
const v = await raw("GET", "proof?key=" + encodeURIComponent(r.key));
t("view: image comes back with its type", v.status === 200 && v.headers.get("content-type") === "image/jpeg" && (await v.arrayBuffer()).byteLength === 8);
t("view: only payment screenshot keys allowed", (await call("GET", "proof?key=" + encodeURIComponent("quotes/wq1.pdf"))).code === "bad_key");
// delete one
const del1 = await call("DELETE", "proof?key=" + encodeURIComponent(r.key));
t("delete one screenshot -> moves to the Bin (file kept under trash/)", del1.bin_id && !store.has(r.key) && store.has("trash/" + r.key) && (await call("GET", `bookings/${bk}`)).proofs.length === 2);
let binItems = (await call("GET", "bin")).items;
t("Bin lists it as a screenshot with a thumbnail", binItems.some((i) => i.kind === "screenshot" && i.thumb === "trash/" + r.key && /Payment screenshot · Ruchitha/.test(i.label) && /₹14,500 payment/.test(i.sub)), binItems);
t("thumbnail in the Bin can be viewed", (await raw("GET", "proof?key=" + encodeURIComponent("trash/" + r.key))).status === 200);
await call("POST", "bin/restore", { ids: [del1.bin_id] });
t("restore -> back on its payment", store.has(r.key) && !store.has("trash/" + r.key) && (await call("GET", `bookings/${bk}`)).proofs.filter((x) => x.payment_id === p1).length === 2);
const del2 = await call("DELETE", "proof?key=" + encodeURIComponent(r.key));
await call("POST", "bin/purge", { ids: [del2.bin_id] });
t("delete from the Bin -> gone from R2 for good", !store.has(r.key) && !store.has("trash/" + r.key) && (await call("GET", `bookings/${bk}`)).proofs.length === 2);
// delete payment, keep screenshots
await call("DELETE", `bookings/${bk}/payments/${p1}`, { proofs: "keep" });
d = await call("GET", `bookings/${bk}`);
t("delete payment + keep -> screenshot moved to 'unlinked', still there", d.proofs.length === 2 && d.proofs.some((x) => x.payment_id === null && x.key.includes("/unlinked/")) && ![...store.keys()].some((k) => k.includes(`/${p1}/`)), d.proofs);
// delete payment and its screenshots
await call("DELETE", `bookings/${bk}/payments/${p2}`, { proofs: "delete" });
d = await call("GET", `bookings/${bk}`);
t("delete payment + delete screenshots -> they go to the Bin", d.proofs.length === 1 && ![...store.keys()].some((k) => k.startsWith("payments/") && k.includes(`/${p2}/`)) && [...store.keys()].some((k) => k.startsWith("trash/") && k.includes(`/${p2}/`)), [...store.keys()]);
const bItem = (await call("GET", "bin")).items.find((i) => i.kind === "payment" && i.label.includes("₹"));
await call("POST", "bin/restore", { ids: [bItem.id] });
d = await call("GET", `bookings/${bk}`);
t("restoring the payment brings back the payment, its invoice and its screenshots", d.payments.some((x) => x.id === p2) && d.proofs.some((x) => x.payment_id === p2), d.proofs);
// a payment and its invoice move to the Bin together (no void invoices left behind)
t("payment invoices go to the Bin with the payment", (await db.prepare(`SELECT COUNT(*) AS n FROM invoices WHERE status='void'`).first()).n === 0);
// couple to Bin: files stay; restore keeps them; delete from Bin removes them (screenshots + quote PDF)
const p3 = (await call("POST", `bookings/${bk}/payments`, { received_on: "2026-12-21", amount: 1000, mode: "UPI" })).id;
await call("POST", `bookings/${bk}/payments/${p3}/proofs`, { data: JPG, type: "image/jpeg" });
const before = store.size, nProofs = (await call("GET", `bookings/${bk}`)).proofs.length;
const cid = d.client.id;
await call("DELETE", `clients/${cid}`);
t("couple in the Bin -> files kept in R2", store.size === before && store.has("quotes/wq1.pdf"));
const bin = (await call("GET", "bin")).items.find((i) => i.kind !== "screenshot");
await call("POST", "bin/restore", { ids: [bin.id] });
t("restore from the Bin -> screenshots show again", (await call("GET", `bookings/${bk}`)).proofs.length === nProofs);
await call("DELETE", `clients/${cid}`);
const bin2 = (await call("GET", "bin")).items.find((i) => i.kind !== "screenshot");
await call("POST", "bin/purge", { ids: [bin2.id] });
t("deleted from the Bin for good -> screenshots and quotation PDF removed from R2", ![...store.keys()].some((k) => k.startsWith(`payments/${bk}/`)) && !store.has("quotes/wq1.pdf"), [...store.keys()]);
// a lead (no booking) deleted for good -> its quote PDF goes
await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, event_location) VALUES ('Z','Zed','7000000000','Goa')`).run();
await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, event_location, event_date, selection_json, quote_json, expires_at, updated_at) VALUES ('zq','h','Z','Zed','7000000000','Goa','2027-01-01','{}','{"total":1}','9999-12-31','2026-12-08')`).run();
await R2.put("quotes/zq.pdf", new Uint8Array([1]));
const { binLead } = await import("../functions/_lib/crm-core.js");
const binId = await binLead(env, "Z");
t("lead in the Bin keeps its PDF", store.has("quotes/zq.pdf"));
await call("DELETE", "bin/" + binId);
t("lead deleted for good -> its quotation PDF removed", !store.has("quotes/zq.pdf"));
console.log(`\n${n} passed`);
