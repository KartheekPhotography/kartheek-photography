/* Database helpers for CRM */
export function nowText() {
  return new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

export function asText(v, max = 2000) {
  return String(v ?? "").trim().slice(0, max);
}

export function safeJson(value, max = 50000) {
  const s = JSON.stringify(value);
  if (!s || s.length > max) throw new Error("payload_too_large");
  return s;
}

export function json(status, data, options = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(options.headers || {}),
    },
  });
}

export function jsonAuth(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store, private" },
  });
}

/* Rate limit helpers */
export async function checkRateLimit(env, key, limit, windowMs, blockMs = 3600000) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const row = await env.DB.prepare("SELECT count, window_start, blocked_until FROM auth_rate_limits WHERE key=?")
    .bind(key).first();

  if (row) {
    if (row.blocked_until && new Date(row.blocked_until).getTime() > now) {
      return { allowed: false, blockedUntil: row.blocked_until };
    }
    if (new Date(row.window_start).getTime() > windowStart) {
      if (row.count >= limit) {
        const blockedUntil = new Date(now + blockMs).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
        await env.DB.prepare("UPDATE auth_rate_limits SET count=count+1, blocked_until=? WHERE key=?")
          .bind(blockedUntil, key).run();
        return { allowed: false, blockedUntil };
      }
      await env.DB.prepare("UPDATE auth_rate_limits SET count=count+1 WHERE key=?").bind(key).run();
      return { allowed: true };
    }
    // Window expired, reset
    await env.DB.prepare("UPDATE auth_rate_limits SET count=1, window_start=?, blocked_until=NULL WHERE key=?")
      .bind(nowText(), key).run();
    return { allowed: true };
  }

  await env.DB.prepare("INSERT INTO auth_rate_limits (key, count, window_start, blocked_until) VALUES (?, 1, ?, NULL)")
    .bind(key, nowText()).run();
  return { allowed: true };
}

export async function recordAudit(env, actor, action, entity, entityId, detail) {
  await env.DB.prepare(
    `INSERT INTO audit_log (actor, action, entity, entity_id, detail_json) VALUES (?, ?, ?, ?, ?)`
  ).bind(actor, action, entity, entityId, JSON.stringify(detail)).run();
}