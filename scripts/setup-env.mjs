// Creates .env with fresh random secrets. Never overwrites an existing file.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env")) {
  console.log(".env already exists, nothing changed.");
  process.exit(0);
}
const secret = () => randomBytes(32).toString("base64");
const word = () => randomBytes(18).toString("base64url");
const [app, owner] = [word(), word()];
const text = readFileSync(".env.example", "utf8")
  .replace("mindease_app:CHANGE_ME", `mindease_app:${app}`)
  .replace("postgres:CHANGE_ME", `postgres:${owner}`)
  .replace(/^MASTER_KEY=$/m, `MASTER_KEY=${secret()}`)
  .replace(/^HASH_KEY=$/m, `HASH_KEY=${secret()}`);
writeFileSync(".env", text, { mode: 0o600 });
console.log("Created .env with new random secrets.");
