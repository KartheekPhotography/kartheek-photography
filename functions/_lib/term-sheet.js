/* Term sheet ("Payment Schedule & Terms"): standard stage presets and wording. */
const OF = "of the total";
export const STAGES = {
  advance: { label: "Advance Payment", terms: `An advance of {amount} ({pct} ${OF}) secures your booking and reserves our team and your dates.` },
  pre: { label: "Payment After Pre-Wedding", terms: `Upon completion of the Pre-Wedding / Post-Wedding shoot, {amount} ({pct} ${OF}) is payable, allowing us to begin the editing.` },
  eng: { label: "Payment After Engagement", terms: `Upon completion of the Engagement shoot, {amount} ({pct} ${OF}) is payable on the day of the event, allowing us to begin the editing.` },
  engOnly: { label: "Payment After Engagement", terms: `Upon completion of the Engagement shoot, {amount} ({pct} ${OF}) is payable, allowing us to begin the editing.` },
  events: { label: "Payment After Completion of All Events", terms: `Once all events have been covered, {amount} ({pct} ${OF}) is payable towards our event coverage and services.` },
  deliv: { label: "Payment After All Deliverables, Except Albums and Final Wedding Video", terms: `On delivery of all deliverables except the albums and final wedding video, {amount} ({pct} ${OF}) is payable.` },
  finalAlbum: { label: "Final Payment Before Album & Final Wedding Video Delivery", terms: `The final {amount} ({pct} ${OF}) is payable before the albums and final wedding video are handed over.` },
  finalNoAlbum: { label: "Final Payment Before Final Wedding Video & Pendrive Delivery", terms: `The final {amount} ({pct} ${OF}) is payable before the final wedding video and pendrive are handed over.` },
};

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

const inr = (n) => { const s = String(Math.abs(Math.round(n))), last3 = s.slice(-3), rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ","); return (rest ? rest + "," : "") + last3; };
const pctText = (amount, total) => (total ? Math.round(amount / total * 10000) / 100 : 0) + "%";

/* When a stage has no saved wording, pick professional wording from its name (falls back to a neutral, polished sentence). */
function wordingFor(label, isFirst, isLast) {
  const l = String(label || "").toLowerCase();
  if (/advance|booking|token|confirm/.test(l)) return STAGES.advance.terms;
  if (/pre[\s-]*wedding|post[\s-]*wedding/.test(l)) return STAGES.pre.terms;
  if (/engagement/.test(l)) return STAGES.engOnly.terms;
  if (/all events|completion|event/.test(l)) return STAGES.events.terms;
  if (/except|deliverable/.test(l)) return STAGES.deliv.terms;
  if (/album/.test(l)) return STAGES.finalAlbum.terms;
  if (/pendrive|final/.test(l) || isLast) return isLast && !/final/.test(l) ? `The remaining balance of {amount} ({pct} ${OF}) is payable to settle the agreed amount in full.` : STAGES.finalNoAlbum.terms;
  if (isFirst) return STAGES.advance.terms;
  return `A further payment of {amount} ({pct} ${OF}) is payable as per the agreed payment schedule.`;
}

/* What the PDF prints for each stage. */
export function termStages(milestones, total) {
  return milestones.map((m, i) => {
    const amount = m.amount, pct = pctText(amount, total);
    const sentence = String(m.terms || wordingFor(m.label, i === 0, i === milestones.length - 1)).replace(/\{amount\}/g, "₹" + inr(amount)).replace(/\{pct\}/g, pct);
    return { title: `${m.label} (${pct})`, amount, sentence, due_date: null };
  });
}
