/* POST /api/auth/verify-otp */
import {
  getConfig,
  MAX_OTP_ATTEMPTS,
  hashOtp,
  hashIp,
  hashSessionToken,
  constantTimeEqual,
  getClientIp,
  isAllowedEmail,
  nowText,
  addDaysText,
  randomToken,
} from "../../_lib/auth.js";
import { checkRateLimit, recordAudit, json } from "../../_lib/db.js";

export async function onRequestPost({ request, env }) {
  const config = getConfig(env);
  const ip = getClientIp(request);
  const ipHash = hashIp(ip);

  // Rate limit: 10 wrong tries per hour per IP
  const ipRate = await checkRateLimit(env, `enter:ip:${ipHash}`, 10, 60 * 60 * 1000);
  if (!ipRate.allowed) {
    return json(429, { success: false, code: "rate_limited", message: "Too many attempts. Try again in an hour." });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { success: false, code: "invalid_json" });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();

  if (!isAllowedEmail(email, config.ADMIN_EMAILS)) {
    await recordAudit(env, "system", "login_verify", "auth", null, { email: "denied", ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }

  if (!/^\d{6}$/.test(code)) {
    await recordAudit(env, email, "login_verify", "auth", null, { invalidFormat: true, ip: ipHash });
    return json(400, { success: false, code: "invalid_code", message: "Please enter a 6-digit code." });
  }

  const row = await env.DB.prepare(
    `SELECT id, code_hash, attempts, expires_at FROM auth_otps
     WHERE email=? AND used_at IS NULL AND expires_at > datetime('now')
     ORDER BY created_at DESC LIMIT 1`
  ).bind(email).first();

  if (!row) {
    await recordAudit(env, email, "login_verify", "auth", null, { noValidCode: true, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }

  // Check attempts
  if (row.attempts >= config.MAX_OTP_ATTEMPTS) {
    await env.DB.prepare(`UPDATE auth_otps SET used_at=? WHERE id=?`).bind(nowText(), row.id).run();
    await recordAudit(env, email, "login_verify", "auth", null, { maxAttempts: true, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }

  // Increment attempts
  await env.DB.prepare(`UPDATE auth_otps SET attempts=attempts+1 WHERE id=?`).bind(row.id).run();

  // Verify code
  const providedHash = hashOtp(code, email, config.OTP_PEPPER);
  if (!constantTimeEqual(row.code_hash, providedHash)) {
    await recordAudit(env, email, "login_verify", "auth", null, { wrongCode: true, attempts: row.attempts + 1, ip: ipHash });
    return json(401, { success: false, code: "invalid_credentials" });
  }

  // Code is valid - mark as used
  await env.DB.prepare(`UPDATE auth_otps SET used_at=? WHERE id=?`).bind(nowText(), row.id).run();

  // Create session
  const sessionToken = randomToken(32);
  const sessionHash = hashSessionToken(sessionToken);
  const expiresAt = addDaysText(config.SESSION_DAYS);
  const sessionId = crypto.randomUUID();

  await env.DB.prepare(
    `INSERT INTO auth_sessions (id, email, created_at, last_seen_at, expires_at, ip_hash, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(sessionId, email, nowText(), nowText(), expiresAt, ipHash, request.headers.get("User-Agent") || "").run();

  // Set cookie
  const cookie = `${config.SESSION_COOKIE}=${sessionToken}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${config.SESSION_DAYS * 24 * 60 * 60}`;

  await recordAudit(env, email, "login_verify", "auth", null, { success: true, sessionId, ip: ipHash });

  return json(200, { success: true, message: "Login successful" }, {
    headers: { "Set-Cookie": cookie },
  });
}