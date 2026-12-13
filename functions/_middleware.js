/* Middleware: host routing, security headers, CRM session check */
import { getConfig, hashSessionToken } from "./_lib/auth.js";

const CRM_HOST = "crm.kartheekphotography.com";
const PUBLIC_HOST = "kartheekphotography.com";

const BLOCKED_PATHS = [
  "/migrations/",
  "/cleanup-worker.js",
  "/google-apps-script/",
  "/tests/",
  "/.wrangler/",
  "/wrangler.toml",
  "/wrangler.",
  "/README.md",
  "/src/",
];

function isBlockedPath(path) {
  if (/^\/src\/(logo|effects|qr)\//.test(path)) return false;   // site artwork (favicon, logo, aperture layers, QR) is public
  return BLOCKED_PATHS.some(p => path.startsWith(p));
}

function securityHeaders(headers, isCrmHost) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isCrmHost) {
    headers.set("X-Robots-Tag", "noindex");
    headers.set("Cache-Control", "no-store, private");
  }
  if (isCrmHost) {
    headers.set("Content-Security-Policy",
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "img-src 'self' data: blob: https://images.kartheekphotography.com https://i.ytimg.com; " +
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com; " +
      "connect-src 'self' https://api.resend.com;"
    );
    return;
  }
  // Public website: same rules plus marketing tracking
  // (Google Tag Manager / GA4, Microsoft Clarity, Meta Pixel).
  const T_SCRIPT = "https://www.googletagmanager.com https://tagmanager.google.com https://*.clarity.ms https://connect.facebook.net";
  const T_IMG = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com https://www.google.co.in https://ssl.gstatic.com https://www.gstatic.com https://*.clarity.ms https://c.bing.com https://www.facebook.com";
  const T_CONNECT = "https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com https://*.clarity.ms https://c.bing.com https://www.facebook.com https://connect.facebook.net";
  headers.set("Content-Security-Policy",
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net " + T_SCRIPT + "; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://tagmanager.google.com https://www.googletagmanager.com; " +
    "font-src 'self' data: https://fonts.gstatic.com; " +
    "img-src 'self' data: https://images.kartheekphotography.com https://i.ytimg.com " + T_IMG + "; " +
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.googletagmanager.com https://www.facebook.com; " +
    "connect-src 'self' https://api.resend.com " + T_CONNECT + ";"
  );
}

export async function onRequest(context) {
  const { request, next, env } = context;
  const config = getConfig(env);
  const url = new URL(request.url);
  const host = url.hostname;
  const path = url.pathname;
  const isCrmHost = host === CRM_HOST;
  const isPublicHost = host === PUBLIC_HOST || host.endsWith(".pages.dev") || host.includes("kartheek-photography.pages.dev");

  // The CRM subdomain must open the CRM application, not the public
  // photography website at the project root.
  if (isCrmHost && (path === "/" || path === "/crm")) {
    const redirectHeaders = new Headers();
    securityHeaders(redirectHeaders, true);
    redirectHeaders.set("Location", new URL(path === "/" ? "/crm/" : "/crm/", url).toString());
    return new Response(null, { status: 302, headers: redirectHeaders });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  securityHeaders(headers, isCrmHost);
  if (isCrmHost && path.startsWith("/crm/img/")) headers.set("Cache-Control", /\/(icon|badge)-/.test(path) ? "no-cache" : "private, max-age=604800");   // background artwork: cache on the phone

  // Block repo internals on both hosts
  if (isBlockedPath(path)) {
    return new Response("Not Found", { status: 404, headers });
  }

  // CRM host routing
  if (isCrmHost) {
    // Allow CRM routes
    const allowedPrefixes = ["/crm/", "/.well-known/", "/src/effects/", "/js/vendor/",   /* js/vendor: the PDF reader used for "Quote image" */ "/api/auth/", "/api/crm/", "/_static/", "/favicon", "/logo", "/assets/"];
    const isAllowed = allowedPrefixes.some(p => path.startsWith(p)) || path === "/";

    if (!isAllowed) {
      return new Response("Not Found", { status: 404, headers });
    }

    // Serve CRM SPA for non-API, non-static paths
    if (path === "/" || (path.startsWith("/crm") && !path.startsWith("/api/") && !path.includes("."))) {
      // Rewrite to crm/index.html - handled by Pages routing
    }

    // Session check for /api/crm/*
    if (path.startsWith("/api/crm/")) {
      const cookieHeader = request.headers.get("Cookie") || "";
      const match = cookieHeader.match(new RegExp(`${config.SESSION_COOKIE}=([^;]+)`));
      const sessionToken = match ? match[1] : null;

      if (!sessionToken) {
        return new Response(JSON.stringify({ success: false, code: "unauthenticated" }), {
          status: 401, headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" },
        });
      }

      const sessionHash = await hashSessionToken(sessionToken);
      const session = await env.DB.prepare(
        `SELECT id, email, expires_at, revoked_at FROM auth_sessions WHERE id=?`
      ).bind(sessionHash).first();

      if (!session || session.revoked_at || new Date(session.expires_at.replace(" ", "T") + "Z").getTime() <= Date.now()) {
        return new Response(JSON.stringify({ success: false, code: "session_expired" }), {
          status: 401, headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" },
        });
      }

      // CSRF check for state-changing methods
      if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method)) {
        const crmHeader = request.headers.get("X-CRM");
        const origin = request.headers.get("Origin");
        if (!crmHeader || origin !== `https://${CRM_HOST}`) {
          return new Response(JSON.stringify({ success: false, code: "csrf_failed" }), {
            status: 403, headers: { ...Object.fromEntries(headers), "Content-Type": "application/json" },
          });
        }
      }
    }
  }

  // Public host: block CRM paths
  if (isPublicHost) {
    const blockedPrefixes = ["/crm", "/api/crm", "/api/auth"];
    // /api/crm-sync feeds the Google Sheets CRM; it has its own token check,
    // so it must stay reachable here (the "/api/crm" prefix used to swallow it).
    if (path !== "/api/crm-sync" && blockedPrefixes.some(p => path.startsWith(p))) {
      return new Response("Not Found", { status: 404, headers });
    }
  }

  return new Response(response.body, { status: response.status, headers });
}