/* POST /api/auth/logout */
import { getConfig, hashSessionToken, getClientIp, hashIp, nowText } from "../../_lib/auth.js";
import { recordAudit, json } from "../../_lib/db.js";

export async function onRequestPost({ request, env }) {
  const config = getConfig(env);
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`${config.SESSION_COOKIE}=([^;]+)`));
  const sessionToken = match ? match[1] : null;

  if (sessionToken) {
    const sessionHash = await hashSessionToken(sessionToken);
    await env.DB.prepare(`UPDATE auth_sessions SET revoked_at=? WHERE id=?`).bind(nowText(), sessionHash).run();
  }

  const cookie = `${config.SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
  const ipHash = await hashIp(getClientIp(request));
  await recordAudit(env, "owner", "logout", "auth", null, { ip: ipHash });

  return json(200, { success: true }, { headers: { "Set-Cookie": cookie } });
}