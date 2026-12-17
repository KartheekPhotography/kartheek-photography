/* Fresh reads for the CRM.
   Cloudflare D1 can answer reads from a nearby copy of the database that is a moment behind.
   Right after a save, the screen reloads and could get that older copy, so the change only showed
   after a manual refresh. CRM requests therefore start at the main database ("first-primary"):
   a save is visible the instant the screen reloads. The website itself is unchanged. */
export function freshEnv(env) {
  try { if (env && env.DB && typeof env.DB.withSession === "function") return { ...env, DB: env.DB.withSession("first-primary") }; } catch {}
  return env;
}
/* wrap a Pages handler: same context, but env.DB reads from the main database */
export const fresh = (fn) => (context) => fn({ ...context, env: freshEnv(context.env) });
