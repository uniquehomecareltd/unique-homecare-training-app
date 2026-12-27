import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim() ?? "";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = (await readdir(path.join(root, "migrations")).catch(() => []))
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (url === "" || files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url });
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  for (const file of files.filter((f) => !done.has(f))) {
    await client.query("begin");
    try {
      await client.query(await readFile(path.join(root, "migrations", file), "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }

  const tables = await client.query(
    "select to_regclass('public.owner_setup_audit') as audit, to_regclass('public.owner_setup_state') as state",
  );
  if (tables.rows[0]?.audit && tables.rows[0]?.state) {
    const state = await client.query("select completed_at from owner_setup_state where id = 1");
    const completed = await client.query(
      `select called_at, viewer_sub, owner_user_id
       from owner_setup_audit
       where outcome = 'completed'
       order by id desc
       limit 1`,
    );
    const michelle = await client.query(
      `select id, name, role, requires_pin_change, (pin_hash is not null) as has_pin
       from users
       where lower(name) = 'michelle thompson' and archived_at is null`,
    );
    const audit = await client.query(
      `select id, called_at, viewer_sub, outcome, owner_user_id
       from owner_setup_audit
       order by id`,
    );
    console.log("owner-setup-audit " + JSON.stringify({
      completedAt: state.rows[0]?.completed_at ?? null,
      completedBy: completed.rows[0]?.viewer_sub ?? null,
      completedAtEvent: completed.rows[0]?.called_at ?? null,
      ownerUserId: completed.rows[0]?.owner_user_id ?? null,
      michelle: michelle.rows.map((row) => ({
        id: row.id,
        name: row.name,
        role: row.role,
        requiresPinChange: row.requires_pin_change,
        hasPin: row.has_pin,
      })),
      audit: audit.rows,
    }));
  }
} finally {
  await client.end();
}
