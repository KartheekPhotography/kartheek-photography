/* Term sheet ("Payment Schedule & Terms"): standard stage presets and wording. */
import { STAGES, OF, inr, pctText, wordingFor } from "../../crm/js/studio/term-words.js";
export { STAGES };

const has = (events, re) => events.filter((e) => e.status !== "cancelled").some((e) => re.test(`${e.title || ""} ${e.event_key || ""}`));
export function detectCase(events) {
  const pre = has(events, /pre[\s-]*wedding|post[\s-]*wedding/i), eng = has(events, /engagement/i);
  const wed = has(events, /(?<!pre[\s-])(?<!post[\s-])wedding/i);
  return { wed, pre, eng, kind: pre && eng ? 1 : pre ? 2 : eng ? 3 : 4 };
}

/* Percentages follow the three sheets you send today; edit any stage afterwards and the rest rebalance. */
export function standardStages({ events, deliverables, bookedOn }) {
  const c = detectCase(events), albums = deliverables.some((d) => /album/i.test(`${d.kind || ""} ${d.title || ""}`));
  const fin = albums ? STAGES.finalAlbum : STAGES.finalNoAlbum;
  const dates = events.map((e) => e.event_date).filter(Boolean).sort(), lastEvent = dates.length ? dates[dates.length - 1] : null;
  const st = (s, pct, due) => ({ label: s.label, terms: s.terms, pct, due_date: null });
  if (c.kind === 1) return [st(STAGES.advance, 10, bookedOn), st(STAGES.pre, 15), st(STAGES.eng, 10), st(STAGES.events, 50, lastEvent), st(STAGES.deliv, 10), st(fin, 5)];
  if (c.kind === 2 || c.kind === 3) return [st(STAGES.advance, 10, bookedOn), st(c.kind === 2 ? STAGES.pre : STAGES.engOnly, 15), st(STAGES.events, 55, lastEvent), st(STAGES.deliv, 15), st(fin, 5)];
  return [st(STAGES.advance, 10, bookedOn), st(STAGES.events, 65, lastEvent), st(STAGES.deliv, 15), st(fin, 10)];
}

export const splitByPct = (pcts, total) => { const a = pcts.map((p) => Math.round(total * p / 100)); a[a.length - 1] += total - a.reduce((x, y) => x + y, 0); return a; };

/* What the PDF prints for each stage. */
export function termStages(milestones, total) {
  return milestones.map((m, i) => {
    const amount = m.amount, pct = pctText(amount, total);
    const sentence = String(m.terms || wordingFor(m.label, i === 0, i === milestones.length - 1)).replace(/\{amount\}/g, "₹" + inr(amount)).replace(/\{pct\}/g, pct);
    return { title: `${m.label} (${pct})`, amount, sentence, due_date: null };
  });
}
