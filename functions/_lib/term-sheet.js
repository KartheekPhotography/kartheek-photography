/* Term sheet ("Payment Schedule & Terms"): standard stage presets and wording. */
const OF = "of the total amount";
export const STAGES = {
  advance: { label: "Advance Payment", terms: `An initial payment of {amount} ({pct} ${OF}) is required to secure the booking and confirm the project.` },
  pre: { label: "Payment After Pre-Wedding", terms: `After the Pre-Wedding / Post-Wedding is completed, {amount} ({pct} ${OF}) is due, allowing us to proceed with editing.` },
  eng: { label: "Payment After Engagement", terms: `After the Engagement shoots are completed, {amount} ({pct} ${OF}) should be paid on the day of the event, allowing us to proceed with editing.` },
  events: { label: "Payment After Completion of All Events", terms: `Once all events are completed, {amount} ({pct} ${OF}) should be paid, covering the event services.` },
  deliv: { label: "Payment After All Deliverables, Except Albums and Final Wedding Video", terms: `After receiving all deliverables except the albums, a payment of {amount} ({pct} ${OF}) is required.` },
  finalAlbum: { label: "Final Payment Before Album & Final Wedding Video Delivery", terms: `The final payment of {amount} ({pct} ${OF}) will be due once the albums are delivered.` },
  engOnly: { label: "Payment After Engagement", terms: `After the Engagement is completed, {amount} ({pct} ${OF}) is due, allowing us to proceed with editing.` },
  finalNoAlbum: { label: "Final Payment Before Final Wedding Video & Pendrive Delivery", terms: `The final payment of {amount} ({pct} ${OF}) will be due before the final wedding video and pendrive are delivered.` },
};

const has = (events, re) => events.filter((e) => e.status !== "cancelled").some((e) => re.test(`${e.title || ""} ${e.event_key || ""}`));
export function detectCase(events) {
  const pre = has(events, /pre[\s-]*wedding|post[\s-]*wedding/i), eng = has(events, /engagement/i);
  return { pre, eng, kind: pre && eng ? 1 : pre ? 2 : eng ? 3 : 4 };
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

const inr = (n) => { const s = String(Math.abs(Math.round(n))), last3 = s.slice(-3), rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ","); return (rest ? rest + "," : "") + last3; };
const pctText = (amount, total) => (total ? Math.round(amount / total * 10000) / 100 : 0) + "%";

/* What the PDF prints for each stage. */
export function termStages(milestones, total) {
  return milestones.map((m) => {
    const amount = m.amount, pct = pctText(amount, total);
    const fallback = `{amount} ({pct} ${OF}) is due.`;
    const sentence = String(m.terms || fallback).replace(/\{amount\}/g, "₹" + inr(amount)).replace(/\{pct\}/g, pct);
    return { title: `${m.label} (${pct})`, amount, sentence, due_date: null };
  });
}
