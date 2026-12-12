/* Local D1 stand-in on node:sqlite, used by tests and the local CRM preview. Not deployed. */
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function makeDb(migrationsDir) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  if (migrationsDir) for (const f of readdirSync(migrationsDir).filter((x) => x.endsWith(".sql")).sort()) db.exec(readFileSync(join(migrationsDir, f), "utf8"));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => { const r = db.prepare(sql).get(...args); return r === undefined ? null : { ...r }; },
    all: async () => ({ results: db.prepare(sql).all(...args).map((r) => ({ ...r })) }),
    run: async () => { const st = db.prepare(sql); if (st.columns().length) return { success: true, results: st.all(...args).map((r) => ({ ...r })), meta: { changes: 0 } }; const r = st.run(...args); return { success: true, meta: { changes: r.changes } }; },  /* like D1: a SELECT (also inside batch) returns its rows */
  });
  return {
    prepare: (sql) => stmt(sql),
    batch: async (stmts) => { db.exec("BEGIN"); try { const out = []; for (const s of stmts) out.push(await s.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } },
    raw: db,
  };
}
