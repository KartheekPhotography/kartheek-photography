/* POST /api/auth/request-otp */
import {
  getConfig,
  randomCode,
  hashOtp,
  hashIp,
  getClientIp,
  isAllowedEmail,
  nowText,
  addMinutesText,
} from "../../_lib/auth.js";
import { checkRateLimit, recordAudit, json } from "../../_lib/db.js";

export async function onRequestPost({ request, env }) {
  const config = getConfig(env);
  const ip = getClientIp(request);
  const ipHash = await hashIp(ip);

  // Rate limit: 10 per hour per IP
  const ipRate = await checkRateLimit(env, `req:ip:${ipHash}`, 10, 60 * 60 * 1000);
  if (!ipRate.allowed) {
    return json(429, { success: false, code: "rate_limited", message: "Too many requests, try again later." });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }
  const email = String(body.email || "").trim().toLowerCase();

  // Always return the same message to prevent email enumeration
  const genericResponse = { success: true, message: "If this email is allowed, a code has been sent." };

  if (!isAllowedEmail(email, config.ADMIN_EMAILS)) {
    await recordAudit(env, "system", "login_send", "auth", null, { email: "denied", ip: ipHash });
    return json(200, genericResponse);
  }

  // Per-email rate limit: 3 per 15 min
  const emailHash = await hashIp(email);
  const emailRate = await checkRateLimit(env, `req:email:${emailHash}`, 3, 15 * 60 * 1000);
  if (!emailRate.allowed) {
    await recordAudit(env, email, "login_send", "auth", null, { rateLimited: true, ip: ipHash });
    return json(200, genericResponse);
  }

  // Also enforce 60s between sends for this email
  const recent = await env.DB.prepare(
    `SELECT created_at FROM auth_otps WHERE email=? ORDER BY created_at DESC LIMIT 1`
  ).bind(email).first();
  if (recent && new Date(recent.created_at.replace(" ", "T") + "Z").getTime() > Date.now() - 60 * 1000) {
    await recordAudit(env, email, "login_send", "auth", null, { tooSoon: true, ip: ipHash });
    return json(200, genericResponse);
  }

  const code = randomCode();
  const codeHash = await hashOtp(code, email, config.OTP_PEPPER);
  const expiresAt = addMinutesText(config.OTP_TTL_MIN);
  const createdAt = nowText();

  await env.DB.prepare(
    `INSERT INTO auth_otps (email, code_hash, created_at, expires_at, attempts, ip_hash)
     VALUES (?, ?, ?, ?, 0, ?)`
  ).bind(email, codeHash, createdAt, expiresAt, ipHash).run();

  // Send OTP email
  try {
    const { subject, html, text } = await import("../../_lib/emailTemplates.js").then(m => m.otpEmail(code));
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Kartheek Photography <enquiries@kartheekphotography.com>", to: [email], subject, html, text }),
    });
  } catch (e) {
    console.error("OTP email send failed:", e);
    // Don't reveal failure to prevent enumeration
  }

  await recordAudit(env, email, "login_send", "auth", null, { ip: ipHash });
  return json(200, genericResponse);
}