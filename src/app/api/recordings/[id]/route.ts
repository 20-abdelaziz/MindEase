import { ApiError, api, idParam, json } from "@/lib/api";
import { audit } from "@/lib/audit";
import { asUser } from "@/lib/db";
import { loadAudio, removeAudio } from "@/lib/recordings";

export const GET = api({ limit: ["listen", 120, 600] }, async ({ user, params }) => {
  const id = idParam(params);
  const r = await asUser(user.id, (tx) => tx.voiceRecording.findFirst({ where: { id, userId: user.id } }));
  if (!r?.storageKey) throw new ApiError(404, "not_found");
  return new Response(new Uint8Array(await loadAudio(user.vault, r.storageKey)), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" },
  });
});

/** ?part=audio removes the sound, ?part=transcript removes the words, no part removes the whole message. */
export const DELETE = api({}, async ({ req, user, params }) => {
  const id = idParam(params);
  const part = req.nextUrl.searchParams.get("part");
  const { key, gone } = await asUser(user.id, async (tx) => {
    const r = await tx.voiceRecording.findFirst({ where: { id, userId: user.id }, include: { transcript: true } });
    if (!r) throw new ApiError(404, "not_found");
    const audio = part === "transcript" && r.storageKey;
    const words = part === "audio" && r.transcript;
    if (!audio && !words) {
      await tx.voiceRecording.delete({ where: { id } });
      if (r.messageId) await tx.message.deleteMany({ where: { id: r.messageId } });
      return { key: r.storageKey, gone: true };
    }
    if (part === "audio") {
      await tx.voiceRecording.update({ where: { id }, data: { storageKey: null } });
      return { key: r.storageKey, gone: false };
    }
    await tx.transcript.deleteMany({ where: { recordingId: id } });
    if (r.messageId) await tx.message.updateMany({ where: { id: r.messageId }, data: { bodyEnc: user.vault.lock("", "message") } });
    return { key: null, gone: false };
  });
  await removeAudio([key]);
  await audit("recording.delete", user.id, part === "audio" || part === "transcript" ? part : "all");
  return json({ ok: true, messageRemoved: gone });
});
