/* GET /api/auth/me - returns current session info */
import { getConfig, hashSessionToken, getClientIp, hashIp, nowText } from "../../_lib/auth.js";
import { json } from "../../_lib/db.js";

export async function onRequestGet({ request, env }) {
  const config = getConfig(env);
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`${config.SESSION_COOKIE}=([^;]+)`));
  const sessionToken = match ? match[1] : null;

  if (!sessionToken) {
    return json(401, { success: false, code: "no_session" });
  }

  const sessionHash = await hashSessionToken(sessionToken);
  const session = await env.DB.prepare(
    `SELECT id, email, created_at, last_seen_at, expires_at, revoked_at
     FROM auth_sessions WHERE id=?`
  ).bind(sessionHash).first();

  if (!session || session.revoked_at || new Date(session.expires_at.replace(" ", "T") + "Z").getTime() <= Date.now()) {
    return json(401, { success: false, code: "session_expired" });
  }

  // Update last_seen_at
  const now = nowText();
  await env.DB.prepare(`UPDATE auth_sessions SET last_seen_at=? WHERE id=?`).bind(now, sessionHash).run();

  return json(200, { success: true, email: session.email });
}