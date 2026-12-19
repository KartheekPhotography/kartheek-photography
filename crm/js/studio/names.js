/* The name to greet a couple by, in messages: the first real name, skipping initials.
   "R Mounica" / "R. Mounica" / "R.Mounica" -> "Mounica"; "Bhuvana K" -> "Bhuvana"; "renu" -> "Renu".
   Shared by the CRM screens and the server's WhatsApp messages. */
export function firstName(n) {
  const t = String(n || "").trim().split(/[\s.]+/).filter(Boolean);
  if (!t.length) return "there";
  const real = t.filter((x) => !/^[A-Za-z]{1,2}$/.test(x));
  const pick = real[0] || t[0];
  return pick.charAt(0).toUpperCase() + pick.slice(1);
}
