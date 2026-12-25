// Free AI replies on this computer: Google's Gemma 4 E2B model, run by llama.cpp. No account and no key.
// Needs about 3 GB of disk space the first time. Afterwards it works offline. Leave it running in its own terminal.
//   npm run ai:local               download if needed, then start
//   npm run ai:local -- --install  only download
import "./env.mjs";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

if (process.platform !== "win32" || process.arch !== "x64") {
  console.error("This helper is for 64-bit Windows. Elsewhere, start llama-server, Ollama or LM Studio yourself and set LOCAL_AI_URL.");
  process.exit(1);
}
const BUILD = "b13700";
const ENGINE = { url: `https://github.com/ggml-org/llama.cpp/releases/download/${BUILD}/llama-${BUILD}-bin-win-vulkan-x64.zip`, sha: "8004d6a1a3ae38f1ba6476d230965b4ef464e8e18d901c743ac8286d7beafde5" };
const MODEL = { url: "https://huggingface.co/ggml-org/gemma-4-E2B-it-GGUF/resolve/2a8538c2e2d4687953a86c422c7c623cfd022880/gemma-4-E2B-it-Q4_0.gguf", sha: "8e30dff3ac4c8434c49a7036fa15564bdbb6044e42bf04550bf1a096ad7e6a52" };
const home = resolve(process.env.DATA_DIR || ".data", "ai");
const engineDir = join(home, `llama-${BUILD}`);
const model = join(home, "gemma-4-E2B-it-Q4_0.gguf");
const server = join(engineDir, "llama-server.exe");
const system = (name) => join(process.env.SystemRoot ?? "C:\\Windows", "System32", name);

async function fetchFile({ url, sha }, to) {
  console.log(`Downloading ${url}`);
  // Windows ships curl; -C - carries on after an interruption.
  execFileSync(system("curl.exe"), ["-L", "--fail", "--retry", "5", "-C", "-", "--no-progress-meter", "-o", `${to}.part`, url], { stdio: "inherit" });
  const hash = createHash("sha256");
  for await (const piece of createReadStream(`${to}.part`)) hash.update(piece);
  if (hash.digest("hex") !== sha) { rmSync(`${to}.part`); throw new Error("The download does not match its published checksum and was removed."); }
  renameSync(`${to}.part`, to);
  console.log(`Checked: ${(statSync(to).size / 1e6).toFixed(0)} MB`);
}
mkdirSync(home, { recursive: true });
if (!existsSync(server)) {
  const zip = join(home, `llama-${BUILD}.zip`);
  await fetchFile(ENGINE, zip);
  mkdirSync(engineDir, { recursive: true });
  execFileSync(system("tar.exe"), ["-xf", zip, "-C", engineDir]);
  rmSync(zip);
  if (!existsSync(server)) throw new Error("llama-server.exe was not found in the archive.");
}
if (!existsSync(model)) await fetchFile(MODEL, model);
if (process.argv.includes("--install")) { console.log("The model is ready. Start it with: npm run ai:local"); process.exit(0); }

const { hostname, port } = new URL(process.env.LOCAL_AI_URL || "http://127.0.0.1:8090");
// A laptop often has a slow built-in graphics chip beside the real card; sharing the work between them is far slower.
const devices = spawnSync(server, ["--list-devices"], { encoding: "utf8", timeout: 30_000 });
const cards = [...`${devices.stdout}${devices.stderr}`.matchAll(/^\s*(\w+\d+): (.+)$/gm)];
const card = cards.find((c) => /nvidia/i.test(c[2])) ?? cards.find((c) => /radeon rx|arc/i.test(c[2]));
if (card) console.log(`Using ${card[2]}`);
// Only this computer can reach it. The page that lists running conversations and the built-in web page are off.
const child = spawn(server, ["-m", model, "--host", hostname === "localhost" ? "127.0.0.1" : hostname, "--port", port || "80", "-c", "16384", "-np", "2", "-ngl", "99", "--no-slots", "--no-webui", ...(card ? ["--device", card[1]] : [])], { stdio: ["ignore", "ignore", "pipe"] });
let tail = "";
child.stderr.on("data", (d) => { tail = (tail + d).slice(-3000); });
child.on("exit", (code) => { if (code) console.error(tail); process.exit(code ?? 0); });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill());
for (;;) {
  if (await fetch(`http://${hostname}:${port}/health`).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}
console.log("Free AI replies are ready. Press Ctrl+C to stop.");
