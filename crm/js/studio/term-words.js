/* Term sheet wording, shared by the server (PDF) and the CRM screens (live preview of each stage's sentence).
   Each stage's sentence uses {amount} and {pct}; they are filled with the stage's ₹ amount and % of the total. */
export const OF = "of the total";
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

export const inr = (n) => { const s = String(Math.abs(Math.round(n))), last3 = s.slice(-3), rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ","); return (rest ? rest + "," : "") + last3; };
export const pctText = (amount, total) => (total ? Math.round(amount / total * 10000) / 100 : 0) + "%";

/* When a stage has no saved wording, pick professional wording from its name (falls back to a neutral, polished sentence). */
export function wordingFor(label, isFirst, isLast) {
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

/* The finished sentence, with the figures filled in. */
export const fillTerms = (tpl, amount, total) => String(tpl || "").replace(/\{amount\}/g, "₹" + inr(amount)).replace(/\{pct\}/g, pctText(amount, total));
