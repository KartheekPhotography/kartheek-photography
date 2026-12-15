/* A PDF sent on WhatsApp from the CRM (quotation, invoice, term sheet), opened from its signed link.
   Only the public site serves it; a wrong, changed or expired link gets a plain "not available" page. */
import { verifyDoc } from "../_lib/wa.js";
import { docBytes } from "../_lib/crm-api.js";

const gone = () => new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kartheek Photography</title><body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 20px;color:#2b2622;line-height:1.5"><h2 style="font-weight:500">This link is not available</h2><p>It may have expired. Please message us on WhatsApp at <a href="https://wa.me/918374967795">+91 83749 67795</a> and we'll send you a fresh one.</p><p>— Kartheek Photography</p></body>`,
  { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function onRequestGet({ params, env, request }) {
  if (new URL(request.url).hostname === "crm.kartheekphotography.com") return gone();
  const doc = env.DB ? await verifyDoc(env, params.token) : null;
  if (!doc) return gone();
  let out = null; try { out = await docBytes(env, doc.kind, doc.id); } catch (e) { console.error("doc link", e); }
  if (!out) return gone();
  return new Response(out.bytes, { status: 200, headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${out.filename}"`, "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex" } });
}
