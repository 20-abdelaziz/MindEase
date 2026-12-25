import { ApiError, api, idParam, json } from "@/lib/api";
import { consentsOf } from "@/lib/consent";
import { asUser } from "@/lib/db";
import { env } from "@/lib/env";
import * as f from "@/lib/fields";
import { requireConsent } from "@/lib/journey";
import { removeAudio, storeAudio } from "@/lib/recordings";
import { transcribe } from "@/lib/speech";
import { MAX_WAV_BYTES, SAMPLE_RATE, isSilent, readWav } from "@/lib/wav";

/** Turns speech into text. `purpose=draft` returns only the text and keeps nothing at all. */
export const POST = api({ limit: ["speech", 30, 600] }, async ({ req, user, params }) => {
  const id = idParam(params);
  if (env().SPEECH_ENABLED !== "true") throw new ApiError(503, "speech_off");
  if (req.headers.get("content-type") !== "audio/wav") throw new ApiError(415, "bad_audio");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_WAV_BYTES) throw new ApiError(413, "too_large");
  const language = f.locale.safeParse(req.nextUrl.searchParams.get("language"));
  const keep = req.nextUrl.searchParams.get("purpose") === "message";
  if (!language.success) throw new ApiError(422, "invalid");
  const mayStore = await asUser(user.id, async (tx) => {
    await requireConsent(tx, user.id);
    if (!(await tx.wellnessSession.findFirst({ where: { id, userId: user.id, endedAt: null }, select: { id: true } }))) throw new ApiError(404, "not_found");
    return (await consentsOf(tx, user.id)).audio_storage;
  });
  const wav = Buffer.from(await req.arrayBuffer());
  const samples = wav.length <= MAX_WAV_BYTES ? readWav(wav) : null;
  if (!samples) throw new ApiError(422, "bad_audio");
  if (isSilent(samples)) throw new ApiError(422, "no_speech");
  let text: string;
  try { text = await transcribe(samples, language.data); }
  catch { throw new ApiError(503, "speech_failed"); }
  if (!text) throw new ApiError(422, "no_speech");
  if (!keep) return json({ text });
  const storageKey = mayStore ? await storeAudio(user.vault, wav) : null;
  try {
    const recording = await asUser(user.id, (tx) => tx.voiceRecording.create({ data: {
      userId: user.id, sessionId: id, storageKey, seconds: samples.length / SAMPLE_RATE,
      transcript: { create: { userId: user.id, locale: language.data, engine: env().SPEECH_MODEL, textEnc: user.vault.lock(text, "transcript") } },
    } }));
    return json({ text, recordingId: recording.id, seconds: recording.seconds, hasAudio: Boolean(storageKey) }, 201);
  } catch (error) { await removeAudio([storageKey]); throw error; }
});
