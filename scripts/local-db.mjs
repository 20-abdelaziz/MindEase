// A private PostgreSQL for development: no Docker, no administrator rights.
// Data lives in .data/postgres. Leave this running in its own terminal.
import "./env.mjs";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import EmbeddedPostgres from "embedded-postgres";

export async function startLocalDb({ ownerUrl, appUrl, dir, quiet = false }) {
  const owner = new URL(ownerUrl);
  const app = new URL(appUrl);
  const database = owner.pathname.slice(1);
  const pg = new EmbeddedPostgres({
    databaseDir: dir,
    user: decodeURIComponent(owner.username),
    password: decodeURIComponent(owner.password),
    port: Number(owner.port),
    persistent: true,
    authMethod: "scram-sha-256",
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
    onError: (e) => quiet || console.error(String(e)),
  });
  if (!existsSync(resolve(dir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  const client = pg.getPgClient();
  await client.connect();
  const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [database]);
  if (!rowCount) await client.query(`create database ${client.escapeIdentifier(database)}`);
  const role = client.escapeIdentifier(decodeURIComponent(app.username));
  const password = client.escapeLiteral(decodeURIComponent(app.password));
  const known = await client.query("select 1 from pg_roles where rolname = $1", [decodeURIComponent(app.username)]);
  await client.query(`${known.rowCount ? "alter" : "create"} role ${role} login nosuperuser nobypassrls password ${password}`);
  await client.end();
  return pg;
}

if (process.argv[1]?.endsWith("local-db.mjs")) {
  const pg = await startLocalDb({
    ownerUrl: process.env.DIRECT_DATABASE_URL,
    appUrl: process.env.DATABASE_URL,
    dir: resolve(process.env.DATA_DIR || ".data", "postgres"),
  });
  console.log("Local PostgreSQL is ready. Press Ctrl+C to stop it.");
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
