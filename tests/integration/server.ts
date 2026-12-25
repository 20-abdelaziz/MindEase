// Starts the built site on its own port, next to a stand-in for the Claude API,
// so every workflow is tested over HTTP against the real PostgreSQL without paying for calls.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { PrismaClient } from "@prisma/client";

if (existsSync(".env")) process.loadEnvFile(".env");
export const SITE = "http://localhost:3100";
export const CLAUDE = "http://127.0.0.1:3199";

let last: unknown = null;
const claude = createServer(async (req, res) => {
  if (req.method === "GET") return void res.end(JSON.stringify(last));
  let raw = "";
  for await (const c of req) raw += c;
  const body = JSON.parse(raw);
  last = { body, beta: req.headers["anthropic-beta"] };
  const said = JSON.stringify(body.messages.at(-1));
  if (said.includes("test:down")) return void res.writeHead(400, { "content-type": "application/json" }).end('{"type":"error","error":{"type":"invalid_request_error","message":"down"}}');
  const refuse = said.includes("test:refuse");
  const pieces = said.includes("test:tag") ? ["[[URG", "ENT]] Please call ", "someone."] : ["That sounds ", "heavy. ", "[[BREA", "THE]]"];
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (type: string, data: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send("message_start", { message: { id: "msg_test", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  if (!refuse) {
    send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    for (const text of pieces) send("content_block_delta", { index: 0, delta: { type: "text_delta", text } });
    send("content_block_stop", { index: 0 });
  }
  send("message_delta", { delta: { stop_reason: refuse ? "refusal" : "end_turn", stop_sequence: null }, usage: { output_tokens: 5 } });
  send("message_stop", {});
  res.end();
});

let site: ChildProcess | undefined;
export default async function setup() {
  if (!existsSync(".next/BUILD_ID")) throw new Error("Run `npm run build` first.");
  await new Promise<void>((ok) => claude.listen(3199, "127.0.0.1", ok));
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", "3100"], {
    env: { ...process.env, NODE_ENV: "production", APP_URL: SITE, AI_PROVIDER: "claude", LOCAL_AI_URL: "", ANTHROPIC_API_KEY: "test-only", ANTHROPIC_BASE_URL: CLAUDE, SMTP_URL: "", DATA_DIR: ".cache/test-data" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; ; i++) {
    if (await fetch(`${SITE}/api/health`).then((r) => r.ok, () => false)) break;
    if (i > 80) throw new Error("The site did not start. Is the database running? (npm run db:local)");
    await new Promise((r) => setTimeout(r, 250));
  }
  return async () => {
    if (site?.pid) process.platform === "win32" ? execFileSync("taskkill", ["/pid", String(site.pid), "/t", "/f"], { stdio: "ignore" }) : site.kill();
    claude.close();
    const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_DATABASE_URL });
    await db.user.deleteMany({ where: { email: { endsWith: "@mindease.test" } } });
    await db.$disconnect();
  };
}
