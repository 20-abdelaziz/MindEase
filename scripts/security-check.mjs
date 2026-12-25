// Looks for the mistakes that automated tests cannot see: secrets in code or in the browser bundle,
// raw HTML, unsafe SQL, routes without the shared guard, and logs that could carry content.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const found = [];
const check = (path, text, rule, pattern) => { const m = text.match(pattern); if (m) found.push(`${path}:${text.slice(0, m.index).split("\n").length} ${rule}`); };
const code = ["src", "scripts", "prisma", "content", "messages"].flatMap(files);
for (const path of code) {
  const text = readFileSync(path, "utf8");
  check(path, text, "looks like a secret", /sk-ant-[\w-]{10}|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|postgres(?:ql)?:\/\/\w+:[^@\s"'`$<{]{6,}@/);
  if (!path.startsWith("src")) continue;
  check(path, text, "raw HTML", /dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\(|new Function\(/);
  check(path, text, "SQL built from strings", /\$(?:queryRawUnsafe|executeRawUnsafe)/);
  check(path, text, "a value from the environment in browser code", /^"use client"[\s\S]*process\.env/);
  check(path, text, "logging request content", /console\.\w+\([^)]*\b(?:body|text|password|token|email)\b[^)"']*\)/);
  if (/route\.ts$/.test(path) && !/health/.test(path)) check(path, text, "route without the shared guard", /export const (?:GET|POST|PUT|PATCH|DELETE) = (?!api\()/);
}
// Secret values must never appear in anything the browser downloads.
if (existsSync(".env") && existsSync(".next/static")) {
  process.loadEnvFile(".env");
  const secrets = ["MASTER_KEY", "HASH_KEY", "DATABASE_URL", "DIRECT_DATABASE_URL", "ANTHROPIC_API_KEY", "SMTP_URL"].filter((k) => process.env[k]);
  for (const path of files(".next/static")) { const text = readFileSync(path, "utf8"); for (const k of secrets) if (text.includes(process.env[k])) found.push(`${path} contains the value of ${k}`); }
} else console.log("Note: no build found, so the browser bundle was not checked.");
if (existsSync(".gitignore") && !/^\.env$/m.test(readFileSync(".gitignore", "utf8"))) found.push(".gitignore does not list .env");
if (found.length) { console.error(found.join("\n")); process.exit(1); }
console.log(`Security check passed (${code.length} files).`);
