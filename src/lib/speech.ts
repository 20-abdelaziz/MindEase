import "server-only";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { env } from "./env";
import type { Locale } from "./locales";

const LANGUAGE: Record<Locale, string> = { en: "english", ar: "arabic", fr: "french", es: "spanish" };
type Transcriber = (audio: Float32Array, options: object) => Promise<{ text: string } | { text: string }[]>;
const store = globalThis as unknown as { mindeaseSpeech?: Promise<Transcriber>; mindeaseQueue?: Promise<unknown> };

async function load(): Promise<Transcriber> {
  const { env: hub, pipeline } = await import("@huggingface/transformers");
  hub.cacheDir = resolve(env().DATA_DIR, "models");
  // A few threads that sleep while waiting. One per core made times swing between 4 and 20 seconds
  // on processors with fast and slow cores, and left nothing for other visitors.
  const session_options = { intraOpNumThreads: Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2))), extra: { session: { intra_op: { allow_spinning: "0" } } } };
  return (await pipeline("automatic-speech-recognition", env().SPEECH_MODEL, { dtype: "q8", session_options })) as unknown as Transcriber;
}

/** Whisper, running inside this server. Audio is never written to disk here and never leaves the machine. */
export async function transcribe(audio: Float32Array, locale: Locale): Promise<string> {
  store.mindeaseSpeech ??= load().catch((e) => { store.mindeaseSpeech = undefined; throw e; });
  const model = await store.mindeaseSpeech;
  // One at a time: two at a time would only slow each other down.
  const job = (store.mindeaseQueue ?? Promise.resolve()).catch(() => {}).then(() =>
    model(audio, { language: LANGUAGE[locale], task: "transcribe", chunk_length_s: 30, stride_length_s: 5 }));
  store.mindeaseQueue = job;
  const result = await job;
  return (Array.isArray(result) ? result.map((r) => r.text).join(" ") : result.text).trim();
}
