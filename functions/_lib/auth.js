/* CRM authentication helpers - reads config from environment */
function getConfig(env) {
  return {
    OTP_PEPPER: env.OTP_PEPPER || "DEV_OTP_PEPPER_CHANGE_IN_PRODUCTION",
    ADMIN_EMAILS: (env.CRM_ADMIN_EMAILS || "kartheekphotography.kp@gmail.com").split(",").map(e => e.trim().toLowerCase()),
    SESSION_COOKIE: "crm_session",
    SESSION_DAYS: 30,
    OTP_TTL_MIN: 10,
    MAX_OTP_ATTEMPTS: 5,
  };
}

async function sha256hex(str) {
  const bytes = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(bytes = 32) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function hashIp(ip) {
  return await sha256hex("ip:" + ip);
}

async function hashOtp(code, email, pepper) {
  return await sha256hex(code + email + pepper);
}

async function hashSessionToken(token) {
  return await sha256hex("sess:" + token);
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "unknown";
}

function isAllowedEmail(email, adminEmails) {
  return adminEmails.includes(email.toLowerCase().trim());
}

function nowText() {
  return new Date().toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

function addDaysText(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

function addMinutesText(minutes) {
  const d = new Date();
  d.setMinutes(d.getMinutes() + minutes);
  return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

export {
  getConfig,
  sha256hex,
  randomToken,
  randomCode,
  hashIp,
  hashOtp,
  hashSessionToken,
  constantTimeEqual,
  getClientIp,
  isAllowedEmail,
  nowText,
  addDaysText,
  addMinutesText,
};