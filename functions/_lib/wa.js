/* WhatsApp from the CRM: personal, ready-to-send messages, and a secure link to the PDF.
   WhatsApp can't attach a file from a link, so the message carries a signed link instead.
   The link opens only that one document, can't be guessed, and works for 180 days. */
import { getConfig } from "./auth.js";

export const DOC_BASE = "https://kartheekphotography.com/doc/";
const KINDS = ["q", "i", "tb", "tq"];   /* quotation, invoice, booking term sheet, quotation term sheet */
const DAYS = 180;

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(env, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("doc-link-v1:" + getConfig(env).OTP_PEPPER), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)))).slice(0, 26);
}
const today = () => Math.floor(Date.now() / 864e5);

export async function signDoc(env, kind, id) {
  if (!KINDS.includes(kind) || !/^[A-Za-z0-9-]{1,64}$/.test(String(id))) throw new Error("bad_doc");
  const exp = (today() + DAYS).toString(36), p = `${kind}.${id}.${exp}`;
  return DOC_BASE + p + "." + (await hmac(env, p));
}
/* Short link (Dec 2026): kartheekphotography.com/d/K7P2QX stands for the long signed link above.
   The 6-letter code is made from the signed link with the same secret, and saved in crm_settings ("dl:<code>" → signed link),
   so it can't be guessed, opens only that one document, and expires with it. Nothing new in the database. */
export const SHORT_BASE = "https://kartheekphotography.com/d/";
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   /* no 0/O or 1/I, easy to read */
export async function shortDoc(env, kind, id) {
  const token = (await signDoc(env, kind, id)).slice(DOC_BASE.length);
  const raw = await hmac(env, "short:" + token);
  let code = ""; for (let i = 0; i < 6; i++) code += ABC[raw.charCodeAt(i) % ABC.length];
  await env.DB.prepare(`INSERT INTO crm_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`).bind("dl:" + code, token).run();
  return SHORT_BASE + code;
}
export async function resolveShort(env, code) {
  if (!/^[A-Z2-9]{6}$/.test(String(code || ""))) return null;
  const row = await env.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind("dl:" + code).first().catch(() => null);
  if (!row) return null;
  const doc = await verifyDoc(env, row.value);
  return doc ? { ...doc, token: row.value } : null;
}
export async function verifyDoc(env, token) {
  const m = /^(q|i|tb|tq)\.([A-Za-z0-9-]{1,64})\.([0-9a-z]{1,8})\.([A-Za-z0-9_-]{26})$/.exec(String(token || ""));
  if (!m) return null;
  const [, kind, id, exp, sig] = m;
  if (parseInt(exp, 36) < today()) return null;
  const want = await hmac(env, `${kind}.${id}.${exp}`);
  let diff = 0; for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? { kind, id } : null;
}

/* ---------- wording ---------- */
const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const niceDate = (ymd) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || "")); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : ""; };
import { firstName } from "../../crm/js/studio/names.js";
export { firstName };
const ev = (e) => String(e || "wedding").trim().toLowerCase() || "wedding";
const SIGN = "Warm regards,\nKartheek\nKartheek Photography\n+91 83749 67795";
/* Payment details for WhatsApp. The message already ends with "Kindly share the payment screenshot…",
   so a Settings note that asks for the screenshot too is left out here (emails still show it). */
function payBlock(s = {}, { noNote = false } = {}) {
  const out = [], upi = String(s.upi_id || "").trim(), bank = String(s.bank_details || "").trim();
  let note = String(s.payment_note || "").trim(); if (noNote || /screenshot/i.test(note)) note = "";
  if (upi) out.push(`UPI: ${upi}`);
  const pp = String(s.phonepe || "").replace(/\D/g, ""); if (pp.length === 10) out.push(`PhonePe / GPay: ${pp.slice(0, 5)} ${pp.slice(5)}`);
  if (bank) out.push(`Bank transfer:\n${bank}`); if (note) out.push(note);
  return out.length ? `*Payment details*\n${out.join("\n")}` : "";
}
const join = (...parts) => parts.filter(Boolean).join("\n\n");

export function quoteText({ name, event, date, total, discount, link }) {
  return join(`Hi ${firstName(name)} 😊`,
    `Thank you for considering Kartheek Photography for your ${ev(event)}${date ? ` on ${niceDate(date)}` : ""}. Here is your quotation:`,
    `📄 ${link}`,   /* Dec 2026: no total here. The PDF lists every event with its price, so the message and the PDF can never disagree */
    "If you'd like to change anything or have any questions, just reply here. I'd be happy to help.", SIGN);
}
export function invoiceText({ name, event, stage, number, amount, due, balance, paid, settings, link, first, stageName }) {
  /* First payment on a booking (usually the advance): the couple has just confirmed, so a warmer thank-you. */
  if (paid && first) return join(`Hi ${firstName(name)},`,
    `Thank you so much for confirming your ${ev(event)} with Kartheek Photography! 🎉 We've received your ${/advance/i.test(stageName || "") ? "advance payment" : "first payment"} of *${inr(amount)}*, and your date is now reserved with us.`,
    `Here is your invoice #${number}:\n📄 ${link}` + (stage ? `\nFor: ${stage}` : "") + (balance > 0 ? `\nBalance remaining: ${inr(balance)}` : ""),
    "We're truly excited to be part of your special day. We'll stay in touch as the dates come closer, and you can message me here anytime.", SIGN);
  if (paid) return join(`Hi ${firstName(name)},`,
    `Thank you! We've received your payment of *${inr(amount)}* for your ${ev(event)}. Here is your invoice #${number}:`,
    `📄 ${link}`, stage ? `For: ${stage}` : "", balance > 0 ? `Balance remaining: ${inr(balance)}` : "Your payment is now complete. Thank you so much!", SIGN);
  return join(`Hi ${firstName(name)},`,
    `Thank you for choosing Kartheek Photography for your ${ev(event)}! Please find your invoice #${number} here:`,
    `📄 ${link}`, stage ? `For: ${stage}` : "",
    [`*Invoice amount: ${inr(amount)}*`, due ? `Due by: ${niceDate(due)}` : "", `Balance after this payment: ${inr(balance)}`].filter(Boolean).join("\n"),
    payBlock(settings), "Kindly share the payment screenshot here once it's done. Thank you!", SIGN);
}
export function reminderText({ name, event, stage, due, dueDate, paid, total, settings }) {
  return join(`Hi ${firstName(name)},`,
    `Hope you're doing well! This is a gentle reminder about the *${/payment/i.test(stage) ? stage : stage + " payment"}* for your ${ev(event)}.`,
    [`*Amount due: ${inr(due)}*`, dueDate ? `Due date: ${niceDate(dueDate)}` : "", `Paid so far: ${inr(paid)} of ${inr(total)}`].filter(Boolean).join("\n"),
    payBlock(settings), "Kindly share the payment screenshot here once it's done. Thank you!", SIGN);
}
export function termText({ name, event, stages, total, link }) {
  return join(`Hi ${firstName(name)},`,
    `Please find the payment schedule and terms for your ${ev(event)} with Kartheek Photography:`,
    stages.map((s) => `• ${s.label}: ${inr(s.amount)}`).join("\n") + `\n*Total: ${inr(total)}*`,
    `📄 Full term sheet: ${link}`,
    "Please take a moment to go through it, and feel free to reach out if you have any questions.", SIGN);
}
/* Which events the link is for ("Pre-Wedding", "Engagement & Haldi") and what is in it. */
export const eventsLabel = (list, fallback) => { const a = (list || []).map((x) => String(x || "").trim()).filter(Boolean); return a.length ? (a.length === 1 ? a[0] : a.slice(0, -1).join(", ") + " & " + a.at(-1)) : fallback || "wedding"; };
const CONTENT = { photos: "photos are", videos: "videos are", highlights: "highlights video is", both: "photos and videos are" };
export function driveText({ name, event, events, content, links, note }) {
  const what = eventsLabel(events, ev(event)), c = CONTENT[content] || "memories are";
  return join(`Hi ${firstName(name)} 😊`,
    `Your ${what} ${c} ready! You can view and download them here:`,
    links.map((l) => `🔗 ${l}`).join("\n"), String(note || "").trim(),
    "It was a joy to be a part of your celebrations. We hope you love them as much as we loved capturing them!", SIGN);
}
