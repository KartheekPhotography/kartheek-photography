/* A couple with a number from another country (Dec 2026): saved with its country code, never treated as Indian.
   Run: node tests/foreign-number.test.js */
import assert from "node:assert/strict";
import fs from "node:fs";
import { makeDb } from "../tools/d1-shim.js";
import { handle } from "../functions/_lib/crm-api.js";
import { normPhoneIN } from "../functions/_lib/meta-capi.js";
const db = makeDb(new URL("../migrations", import.meta.url).pathname);
const env = { DB: db, OTP_PEPPER: "pep" };
const call = async (method, path, body) => { const r = await handle({ request: new Request("https://crm.test/api/crm/" + path, { method, headers: { "X-CRM": "1" }, body: body ? JSON.stringify(body) : undefined }), env, params: { path: path.split("?")[0].split("/") } }); return { status: r.status, ...(await r.json()) }; };
let n = 0; const ok = (name, c, info = "") => { assert.ok(c, name + " " + info); n++; console.log("ok -", name); };

let r = await call("POST", "enquiries", { name: "Sara", channel: "whatsapp", phone: "+1 (617) 513-6465", location: "Boston" });
ok("lead with a US number is added", r.status === 200 && (r.session_id || r.id), JSON.stringify(r));
const sid = r.session_id || r.id;
const row = await db.prepare(`SELECT customer_phone FROM quote_sessions WHERE session_id=?`).bind(sid).first();
ok("saved with its country code", row.customer_phone === "+16175136465", row.customer_phone);
r = await call("GET", "contacts/" + sid); ok("contacts show the full number", r.contacts.phones[0].value === "+16175136465", JSON.stringify(r.contacts.phones));
r = await call("POST", "contacts/" + sid, { kind: "phone", value: "+44 7700 900123", who: "family" }); ok("a UK family number can be added", r.status === 200 && r.contacts.phones.some((p) => p.value === "+447700900123"), JSON.stringify(r));
r = await call("POST", "contacts/" + sid + "/main", { kind: "phone", value: "+447700900123" }); ok("and made the main number", r.status === 200);
ok("main number kept with its code", (await db.prepare(`SELECT main_phone FROM lead_crm WHERE session_id=?`).bind(sid).first()).main_phone === "+447700900123");
r = await call("POST", "enquiries", { name: "Bad", channel: "whatsapp", phone: "+1 617" }); ok("too short foreign number refused, with a clear message", r.status === 400 && /country code/.test(r.message || r.error_message || JSON.stringify(r)), JSON.stringify(r));
r = await call("POST", "enquiries", { name: "Ravi", channel: "call", phone: "+91 98765 43210" }); ok("Indian +91 still saved as 10 digits", (await db.prepare(`SELECT customer_phone FROM quote_sessions WHERE session_id=?`).bind(r.session_id || r.id).first()).customer_phone === "9876543210");
ok("Meta gets the number with its own country code", normPhoneIN("+16175136465") === "16175136465" && normPhoneIN("9876543210") === "919876543210");

/* CRM WhatsApp links (waDigits in crm/js/studio/v-leads.js) */
const src = fs.readFileSync(new URL("../crm/js/studio/v-leads.js", import.meta.url), "utf8");
const waDigits = new Function("return " + src.match(/export const waDigits = (\(p\) => \{[^\n]*\});/)[1])();
ok("WhatsApp: US number used as it is", waDigits("+16175136465") === "16175136465");
ok("WhatsApp: Indian numbers get 91", waDigits("9876543210") === "919876543210" && waDigits("+91 98765 43210") === "919876543210");
console.log(`${n} checks. PASS foreign number`);
