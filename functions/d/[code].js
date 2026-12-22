/* Short link to a PDF sent on WhatsApp (Dec 2026): kartheekphotography.com/d/K7P2QX.
   WhatsApp's preview robot gets a small page with the logo and a title (the card above the message);
   a person tapping the link goes straight to the PDF (/doc/<signed link>), exactly as before. */
import { resolveShort } from "../_lib/wa.js";

const NO = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const gone = () => new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kartheek Photography</title><body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 20px;color:#2b2622;line-height:1.5"><h2 style="font-weight:500">This link is not available</h2><p>It may have expired. Please message us on WhatsApp at +91 83749 67795 and we'll send it again.</p></body>`,
  { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", ...NO } });
const TITLE = { q: "Your quotation", i: "Your invoice", tb: "Your payment schedule", tq: "Your payment schedule" };
const BOT = /WhatsApp|facebookexternalhit|Facebot|TelegramBot|Twitterbot|Slackbot|LinkedInBot|Discordbot|Googlebot|bingbot|Applebot|SkypeUriPreview|redditbot|Embedly|Pinterest/i;

export async function onRequestGet({ params, env, request }) {
  const url = new URL(request.url);
  if (url.hostname === "crm.kartheekphotography.com") return gone();
  const doc = env.DB ? await resolveShort(env, params.code) : null;
  if (!doc) return gone();
  const target = `${url.origin}/doc/${doc.token}`;
  if (!BOT.test(request.headers.get("User-Agent") || "")) return new Response(null, { status: 302, headers: { Location: target, ...NO } });
  const title = `${TITLE[doc.kind] || "Your document"} – Kartheek Photography`, img = `${url.origin}/src/logo/share.jpg`;
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="Kartheek Photography">
<meta property="og:title" content="${title}"><meta property="og:description" content="Tap to view the PDF">
<meta property="og:url" content="${url.origin}${url.pathname}"><meta property="og:image" content="${img}">
<meta property="og:image:width" content="600"><meta property="og:image:height" content="600"><meta property="og:image:type" content="image/jpeg">
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${target}"></head><body><a href="${target}">${title}</a></body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", ...NO } });
}
