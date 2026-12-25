import "server-only";
import { z } from "zod";

const key = z.string().refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64");
const blank = (v: unknown) => (v === "" ? undefined : v);

const schema = z.object({
  APP_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  MASTER_KEY: key,
  HASH_KEY: key,
  AI_PROVIDER: z.preprocess(blank, z.enum(["auto", "claude", "local", "builtin"]).default("auto")),
  CLAUDE_MODEL: z.preprocess(blank, z.string().default("claude-opus-5-6")),
  // Only this computer: the site tells people that a local model keeps their words here.
  LOCAL_AI_URL: z.preprocess(blank, z.url().refine((u) => /^http:$/.test(new URL(u).protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(u).hostname), "must be this computer").optional()),
  LOCAL_AI_MODEL: z.preprocess(blank, z.string().default("local")),
  SPEECH_ENABLED: z.preprocess(blank, z.enum(["true", "false"]).default("true")),
  SPEECH_MODEL: z.preprocess(blank, z.string().default("onnx-community/whisper-small")),
  SMTP_URL: z.preprocess(blank, z.string().optional()),
  MAIL_FROM: z.preprocess(blank, z.string().default("MindEase <no-reply@example.com>")),
  CONTACT_EMAIL: z.preprocess(blank, z.email().optional()),
  DATA_DIR: z.preprocess(blank, z.string().default(".data")),
});

let cached: z.infer<typeof schema> | undefined;
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    // Names only: values must never reach a log.
    throw new Error(`Check these settings in .env: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
  }
  return (cached = parsed.data);
}
export const isHttps = () => env().APP_URL.startsWith("https://");
export const aiProvider = () => {
  const { AI_PROVIDER, LOCAL_AI_URL } = env();
  if (AI_PROVIDER === "local") return LOCAL_AI_URL ? "local" : "builtin";
  if (AI_PROVIDER !== "auto") return AI_PROVIDER;
  return process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? "claude" : LOCAL_AI_URL ? "local" : "builtin";
};
