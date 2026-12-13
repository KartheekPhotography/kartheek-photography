/* One-time update (Dec 2026): old quotations get the new event names and bullet points, so every quotation
   reads the same. Only text that is still exactly our old standard wording is replaced; anything you typed
   yourself, and every amount, stays as it is. A copy of each changed quotation is kept in crm_settings
   (keys "wording_v2_bak:…") so it can be put back. Runs once, the first time the CRM is opened after deploy. */
const MAP = [{"key": "engagement", "opt": 2, "old_names": ["Engagement - 2 persons"], "old_services": [["Cinematic Video, Candid and Traditional Photography & Videography"]], "name": "Engagement - Essential", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional photography and videography, with candid moments in our hybrid style", "Every key moment of your event, beautifully covered"]}, {"key": "engagement", "opt": 4, "old_names": ["Engagement - 4 persons"], "old_services": [["Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Engagement Highlights Video"]], "name": "Engagement - Signature", "services": ["Covered by 4 professionals", "Complete candid and traditional photography and videography, with a dedicated team for each", "Complimentary aerial drone coverage", "A cinematic highlights video", "Wider coverage of your guests and every moment"]}, {"key": "reception", "opt": 2, "old_names": ["Reception - 2 persons"], "old_services": [["Cinematic Video, Candid and Traditional Photography & Videography"]], "name": "Reception - Essential", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional photography and videography, with candid moments in our hybrid style", "Every key moment of your event, beautifully covered"]}, {"key": "reception", "opt": 4, "old_names": ["Reception - 4 persons"], "old_services": [["Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Reception Highlights Video"]], "name": "Reception - Signature", "services": ["Covered by 4 professionals", "Complete candid and traditional photography and videography, with a dedicated team for each", "Complimentary aerial drone coverage", "A cinematic highlights video", "Wider coverage of your guests and every moment"]}, {"key": "prewedding", "opt": "photos", "old_names": [], "old_services": [["Unlimited edited photographs", "Photo slideshow video", "Customized Pre-Wedding Magazine", "Customized Wedding invitation image"]], "name": "Pre-Wedding", "services": ["Unlimited, professionally edited photographs", "A curated photo slideshow video", "A personalised Pre-Wedding magazine", "A personalised wedding invitation design"]}, {"key": "prewedding", "opt": "video", "old_names": [], "old_services": [["Cinematic video song, including aerial drone shots", "Save-the-date video"]], "name": "Pre-Wedding", "services": ["A cinematic video song, with aerial drone shots", "A save-the-date video"]}, {"key": "prewedding", "opt": "both", "old_names": [], "old_services": [["Unlimited edited photographs", "Photo slideshow video", "Customized Pre-Wedding Magazine", "Customized Wedding invitation image", "Cinematic video song, including aerial drone shots", "Save-the-date video"]], "name": "Pre-Wedding", "services": ["Unlimited, professionally edited photographs", "A curated photo slideshow video", "A personalised Pre-Wedding magazine", "A personalised wedding invitation design", "A cinematic video song, with aerial drone shots", "A save-the-date video"]}, {"key": "pellikuthuru", "opt": "-", "old_names": [], "old_services": [["Traditional Photography & Videography"]], "name": "Pellikuthuru", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional photography and videography, with candid moments in our hybrid style", "Every key moment of your event, beautifully covered"]}, {"key": "pellikoduku", "opt": "-", "old_names": [], "old_services": [["Traditional Photography & Videography"]], "name": "Pellikoduku", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional photography and videography, with candid moments in our hybrid style", "Every key moment of your event, beautifully covered"]}, {"key": "vratham", "opt": "-", "old_names": [], "old_services": [["Traditional Photography & Videography"]], "name": "Vratham", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional photography and videography, with candid moments in our hybrid style", "Every key moment of your event, beautifully covered"]}, {"key": "sangeeth", "opt": "-", "old_names": [], "old_services": [["Cinematic Video, Candid & Traditional Photography & Videography"]], "name": "Sangeeth", "services": ["Covered by 4 professionals", "Complete candid and traditional photography and videography, with a dedicated team for each", "Cinematic video coverage", "Every performance and celebration, captured from every angle"]}, {"key": "mehandi", "opt": "-", "old_names": [], "old_services": [["Cinematic Video, Candid Photography & Videography"]], "name": "Mehandi", "services": ["A team of 2 professionals", "Candid photography and videography", "Cinematic video coverage"]}, {"key": "wedding", "opt": "-", "old_names": [], "old_services": [["Coverage of Wedding Rituals, Cinematic, Candid and Traditional Photography & Videography (with Drone Coverage), Wedding Highlights Video"]], "name": "Wedding", "services": ["Covered by 4 professionals", "Complete coverage of every wedding ritual", "Complete candid and traditional photography and videography, with a dedicated team for each", "Complimentary aerial drone coverage", "A cinematic wedding highlights video", "A full-length video of your entire wedding"]}, {"key": "haldi_bride", "opt": "-", "old_names": [], "old_services": [["Cinematic Video, Candid & Traditional Photography & Videography"]], "name": "Bride Haldi", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional and candid photography and videography", "Cinematic video coverage"]}, {"key": "haldi_groom", "opt": "-", "old_names": [], "old_services": [["Cinematic Video, Candid & Traditional Photography & Videography"]], "name": "Groom Haldi", "services": ["A team of 2 professionals, in our signature hybrid style", "Traditional and candid photography and videography", "Cinematic video coverage"]}, {"key": "haldi_couple", "opt": "-", "old_names": [], "old_services": [["Cinematic Video, Candid & Traditional Photography & Videography"]], "name": "Couple Haldi", "services": ["Covered by 4 professionals", "Complete candid and traditional photography and videography, with a dedicated team for each", "Cinematic video coverage"]}];
const DONE = "wording_v2b_done";   /* v2b: CRM quotations keep their lines inside { lines, terms, … } — the first run missed them */
const same = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
const byKey = (k) => MAP.filter((e) => e.key === k);

/* the standard entry a line belongs to, or null */
function entryFor(l) {
  let es = l.key ? byKey(l.key) : [];
  if (!es.length) es = MAP.filter((e) => e.name === l.name || e.old_names.includes(l.name));
  if (!es.length) return null;
  if (es.length === 1) return es[0];
  return es.find((e) => e.name === l.name || e.old_names.includes(l.name)) && es.filter((e) => e.name === l.name || e.old_names.includes(l.name)).length === 1
    ? es.find((e) => e.name === l.name || e.old_names.includes(l.name))
    : es.find((e) => e.old_services.some((s) => same(s, l.services)) || same(e.services, l.services)) || null;
}
export function refreshLine(l) {
  if (!l || typeof l !== "object") return l;
  const e = entryFor(l); if (!e) return l;
  const out = { ...l };
  if (e.old_names.includes(l.name)) out.name = e.name;
  if (e.old_services.some((s) => same(s, l.services))) out.services = [...e.services];
  return out;
}
export const refreshLines = (lines) => { let changed = false; const out = (Array.isArray(lines) ? lines : []).map((l) => { const n = refreshLine(l); if (n !== l && JSON.stringify(n) !== JSON.stringify(l)) changed = true; return n; }); return { lines: out, changed }; };

let ran = false;
export async function runWordingUpdate(env) {
  if (ran) return; ran = true;
  try { await doUpdate(env); } catch (e) { ran = false; throw e; }   /* if it failed, try again on the next request */
}
async function doUpdate(env) {
  const done = await env.DB.prepare(`SELECT value FROM crm_settings WHERE key=?`).bind(DONE).first().catch(() => null);
  if (done) return;
  const now = new Date().toISOString(), stmts = [], bak = (t, id, v) => env.DB.prepare(`INSERT OR IGNORE INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?)`).bind(`wording_v2_bak:${t}:${id}`, v, now);
  let n = 0;
  const cq = (await env.DB.prepare(`SELECT id, lines_json FROM crm_quotes`).all()).results || [];
  for (const r of cq) { let p; try { p = JSON.parse(r.lines_json); } catch { continue; }
    const arr = Array.isArray(p) ? p : p && Array.isArray(p.lines) ? p.lines : null; if (!arr) continue;
    const { lines, changed } = refreshLines(arr); if (!changed) continue;
    stmts.push(bak("crm_quotes", r.id, r.lines_json), env.DB.prepare(`UPDATE crm_quotes SET lines_json=? WHERE id=?`).bind(JSON.stringify(Array.isArray(p) ? lines : { ...p, lines }), r.id)); n++; }
  for (const t of ["quotes", "quote_revisions"]) {
    const rows = (await env.DB.prepare(`SELECT rowid AS rid, quote_json FROM ${t}`).all().catch(() => ({ results: [] }))).results || [];
    for (const r of rows) { let q; try { q = JSON.parse(r.quote_json); } catch { continue; }
      if (!q || !Array.isArray(q.lines)) continue;
      const { lines, changed } = refreshLines(q.lines); if (!changed) continue;
      stmts.push(bak(t, r.rid, r.quote_json), env.DB.prepare(`UPDATE ${t} SET quote_json=? WHERE rowid=?`).bind(JSON.stringify({ ...q, lines }), r.rid)); n++; }
  }
  stmts.push(env.DB.prepare(`INSERT OR REPLACE INTO crm_settings (key, value, updated_at) VALUES (?, ?, ?)`).bind(DONE, String(n), now));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
}
