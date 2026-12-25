import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { readWav } from "@/lib/wav";
if (existsSync(".env")) process.loadEnvFile(".env");
const model = resolve(process.env.DATA_DIR || ".data", "models", process.env.SPEECH_MODEL || "onnx-community/whisper-small");
// Runs the real model, so it is skipped until the model has been downloaded by a first recording.
it.skipIf(!existsSync(model))("turns a spoken English sentence into text", async () => {
  const { transcribe } = await import("@/lib/speech");
  const text = await transcribe(readWav(readFileSync("tests/fixtures/tired.wav"))!, "en");
  expect(text.toLowerCase()).toMatch(/long day at work.*tired/);
}, 90_000);
