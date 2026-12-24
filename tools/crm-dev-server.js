/* Local preview of the Studio CRM with seeded sample data (no Cloudflare needed).  node tools/crm-dev-server.js [port] */
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { makeDb } from "./d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import * as workspace from "../functions/api/crm/workspace.js";
import * as leads from "../functions/api/crm/leads.js";
const root = new URL("..", import.meta.url).pathname, port = +process.argv[2] || 8799;
const db = makeDb(root + "migrations"); const env = { DB: db, RESEND_API_KEY: "x" };
globalThis.fetch = async () => new Response(JSON.stringify({ id: "re_dev" }), { status: 200 });
const q = (lines, total) => JSON.stringify({ total, installments: 3, terms: ["Travel included."], lines });
const L = (key, name, services, amount) => ({ key, name, services, amount });
const seed = [["s1", "Anusha Reddy", "9133223684", "anusha@example.com", "Hyderabad", "2027-02-14", 95000, "Negotiation"], ["s2", "Rohit & Meera", "9876543210", "rohit@example.com", "Vijayawada", "2027-03-05", 140000, "Follow-up"], ["s3", "Sandeep Varma", "9000011111", "", "Guntur", "2027-01-22", 72000, "New"], ["s4", "Priya Nair", "9012345678", "priya@example.com", "Kochi", "2026-12-20", 118000, "Contacted"], ["s5", "Harsha Teja", "9345678901", "harsha@example.com", "Hyderabad", "2027-04-10", 65000, "Lost"]];
for (const [sid, n, ph, em, loc, ed, tot, st] of seed) {
  await db.prepare(`INSERT INTO quote_sessions (session_id, customer_name, customer_phone, customer_email, event_location, quote_count, build_count, download_count) VALUES (?,?,?,?,?,2,5,1)`).bind(sid, n, ph, em, loc).run();
  const lines = [L("engagement", "Engagement", ["Candid photography", "Cinematic video"], Math.round(tot * .3)), L("wedding", "Wedding", ["Candid", "Traditional", "Drone"], Math.round(tot * .6)), L("albums", "Albums", ["2 × 40 sheets"], tot - Math.round(tot * .3) - Math.round(tot * .6))];
  await db.prepare(`INSERT INTO quotes (id, access_token_hash, session_id, customer_name, customer_phone, customer_email, event_location, event_date, selection_json, quote_json, expires_at) VALUES (?,?,?,?,?,?,?,?,'{}',?, '9999-12-31 00:00:00')`).bind("q" + sid, "h" + sid, sid, n, ph, em, loc, ed, q(lines, tot)).run();
  await db.prepare(`INSERT OR IGNORE INTO lead_crm (session_id, lead_status, next_follow_up) VALUES (?,?,?)`).bind(sid, st, st === "Follow-up" ? "2026-11-28" : st === "Contacted" ? "2026-12-03" : null).run();
}
const call = async (m, p, b) => (await handle({ request: new Request("http://x/api/crm/" + p, { method: m, body: b ? JSON.stringify(b) : undefined }), env, params: { path: p.split("?")[0].split("/") } })).json();
let r = await call("POST", "quotes", { session_id: "s2" });
await call("PATCH", "quotes/" + r.id, { discount_type: "percent", discount_value: 8, discount_reason: "Referral" }); const b1 = (await call("POST", `quotes/${r.id}/accept`, {})).booking_id;
let d = await call("GET", "bookings/" + b1);
for (const [c, a] of [["albums", 18000], ["primary_team", 30000], ["secondary_team", 14000], ["travelling", 8000], ["editing", 16000], ["live", 6000]]) { const row = d.costs.find((x) => x.component === c); if (row) await call("PATCH", `bookings/${b1}/costs/${row.id}`, { planned_amount: a }); else await call("POST", `bookings/${b1}/costs`, { component: c, planned_amount: a }); }   /* live streaming isn't a default any more */
await call("POST", `bookings/${b1}/payments`, { received_on: "2026-11-10", amount: 40000, mode: "UPI", reference: "UTR4421" });
await call("POST", "invoices", { booking_id: b1 }); await call("POST", `bookings/${b1}/notes`, { body: "Prefers candid over traditional. Mother handles payments." });
r = await call("POST", "quotes", { session_id: "s4" }); await call("PATCH", "quotes/" + r.id, { discount_type: "flat", discount_value: 8000 }); const b2 = (await call("POST", `quotes/${r.id}/accept`, {})).booking_id;
await call("POST", `bookings/${b2}/payments`, { received_on: "2026-11-02", amount: 30000, mode: "Bank transfer" });
await call("PUT", "settings", { upi_id: "kartheek@upi", bank_details: "Kartheek Photography\nA/C 000123456\nIFSC SBIN0000001" });
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const send = (res, resp) => resp.arrayBuffer().then((b) => { res.writeHead(resp.status, Object.fromEntries(resp.headers)); res.end(Buffer.from(b)); });
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"); let body = ""; for await (const c of req) body += c;
  const mk = (m) => new Request(u, { method: m, body: ["GET", "HEAD"].includes(m) ? undefined : body || undefined });
  try {
    if (u.pathname === "/api/auth/me") return send(res, Response.json({ success: true, email: "kartheekphotography.kp@gmail.com" }));
    if (u.pathname === "/api/auth/logout") return send(res, Response.json({ success: true }));
    if (u.pathname === "/api/crm/workspace") return send(res, await workspace.onRequestGet({ env }));
    const lm = u.pathname.match(/^\/api\/crm\/leads\/([^/]+)$/);
    if (lm) return send(res, await (req.method === "DELETE" ? leads.onRequestDelete : leads.onRequestPatch)({ request: mk(req.method), env, params: { sessionId: decodeURIComponent(lm[1]) } }));
    if (u.pathname.startsWith("/api/crm/")) return send(res, await handle({ request: mk(req.method), env, params: { path: u.pathname.slice(9).split("/").filter(Boolean) } }));
    let f = path.join(root, u.pathname === "/" ? "crm/index.html" : u.pathname); if (u.pathname.endsWith("/")) f += "index.html";
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("404"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  } catch (e) { console.error(e); res.writeHead(500); res.end(String(e)); }
}).listen(port, () => console.log("CRM preview on http://localhost:" + port + "/crm/"));
