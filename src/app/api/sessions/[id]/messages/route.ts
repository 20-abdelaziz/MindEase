import { z } from "zod";
import dialogue from "@content/dialogue.json";
import { ApiError, api, idParam, isId } from "@/lib/api";
import { audit } from "@/lib/audit";
import { builtinReply, splitAction } from "@/lib/builtin";
import { companions, promptParts } from "@/lib/catalog";
import { claudeReply } from "@/lib/companion";
import { localReply, soundsUrgent } from "@/lib/local-ai";
import { consentsOf } from "@/lib/consent";
import { asUser } from "@/lib/db";
import { aiProvider } from "@/lib/env";
import * as f from "@/lib/fields";
import type { Locale, ModeId } from "@/lib/locales";
import { mentionsMedicine, namesDoctor, needsUrgentSupport } from "@/lib/safety";

const body = z.strictObject({ text: f.text(4000).pipe(z.string().min(1)), recordingId: z.string().refine(isId).optional() });
const HUMAN_NUDGE_EVERY = 25;

/** Streams newline-delimited JSON: start, delta, replace, urgent, action, done. */
export const POST = api({ body, limit: ["message", 60, 600] }, async ({ req, body, user, params }) => {
  const id = idParam(params);
  const provider = aiProvider();
  // A model on this computer adds a second look at the meaning. Nothing leaves the machine.
  const urgent = needsUrgentSupport(body.text) || (provider === "local" && await soundsUrgent(body.text, req.signal));
  const { session, history, mayUseAi, userMessage } = await asUser(user.id, async (tx) => {
    const session = await tx.wellnessSession.findFirst({ where: { id, userId: user.id, kind: "CONVERSATION" } });
    if (!session) throw new ApiError(404, "not_found");
    if (session.endedAt) throw new ApiError(409, "session_ended");
    const recent = await tx.message.findMany({ where: { sessionId: id }, orderBy: { createdAt: "desc" }, take: 80 });
    const userMessage = await tx.message.create({ data: { sessionId: id, userId: user.id, author: "USER", characterId: session.characterId, modeId: session.modeId, bodyEnc: user.vault.lock(body.text, "message") } });
    if (body.recordingId) {
      const { count } = await tx.voiceRecording.updateMany({ where: { id: body.recordingId, sessionId: id, userId: user.id, messageId: null }, data: { messageId: userMessage.id } });
      if (!count) throw new ApiError(404, "not_found");
    }
    if (urgent) await tx.sessionEvent.create({ data: { sessionId: id, userId: user.id, type: "SUPPORT_SHOWN" } });
    return {
      session, userMessage, mayUseAi: (await consentsOf(tx, user.id)).ai_processing,
      history: recent.reverse().map((m) => ({ author: m.author, modeId: m.modeId, text: user.vault.unlock<string>(m.bodyEnc, "message") })).filter((m) => m.text),
    };
  });
  const locale = session.locale as Locale;
  const modeId = session.modeId as ModeId;
  const companion = (await companions(locale)).find((c) => c.id === session.characterId)!;
  const builtin = () => builtinReply({ text: body.text, history, locale, mode: modeId, speaker: companion });
  // Consent covers sending words to Anthropic, so a local model does not need it.
  const ai = urgent ? null : provider === "local" ? "local" : provider === "claude" && mayUseAi ? "claude" : null;
  const turns = history.filter((h) => h.author === "USER").length + 1;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (event: object) => { if (open) try { controller.enqueue(new TextEncoder().encode(`${JSON.stringify(event)}\n`)); } catch { open = false; } };
      let said = "";
      let action: string | undefined;
      let flagged = urgent;
      let source: "claude" | "local" | "builtin" | "safety" = urgent ? "safety" : ai ?? "builtin";
      const flag = async () => {
        flagged = true;
        await asUser(user.id, (tx) => tx.sessionEvent.create({ data: { sessionId: id, userId: user.id, type: "SUPPORT_SHOWN" } }));
      };
      try {
        send({ type: "start", userMessageId: userMessage.id, source });
        if (urgent) { said = dialogue[locale].crisis; send({ type: "urgent" }); send({ type: "delta", text: said }); }
        else if (ai) {
          let raw = "";
          let sent = 0;
          try {
            const { promptStyle, modeRules } = await promptParts(session.characterId, modeId);
            const persona = { name: companion.name, about: companion.about, promptStyle, modeRules, locale };
            for await (const piece of (ai === "local" ? localReply : claudeReply)(persona, [...history, { author: "USER" as const, text: body.text }], req.signal)) {
              raw += piece;
              if ("[[URGENT]]".startsWith(raw.trimStart().slice(0, 10)) && raw.trimStart().length < 10) continue;
              if (!flagged && raw.trimStart().startsWith("[[URGENT]]")) { await flag(); send({ type: "urgent" }); }
              const clean = raw.replace(/^\s*\[\[URGENT\]\]\s*/, "");
              const visible = clean.includes("[") ? clean.slice(0, clean.indexOf("[")) : clean; // hold back control tags
              if (visible.length > sent) { send({ type: "delta", text: visible.slice(sent) }); sent = visible.length; }
            }
            const result = splitAction(raw.replace(/^\s*\[\[URGENT\]\]\s*/, ""));
            if (!result.text) throw new Error("empty");
            said = result.text; action = result.action;
            if (mentionsMedicine(body.text) && !namesDoctor(said)) said += ` ${dialogue[locale].medicine}`;
            send({ type: "replace", text: said });
          } catch (error) {
            // Declined, offline, out of credit or interrupted: the built-in companion steps in, and says so.
            if (!req.signal.aborted) console.error("companion service failed", error instanceof Error ? error.name : "unknown");
            source = "builtin";
            const r = builtin();
            said = r.text; action = r.action;
            send({ type: "replace", text: said, source });
          }
        } else { const r = builtin(); said = r.text; action = r.action; send({ type: "delta", text: said }); }
        if (!flagged && turns % HUMAN_NUDGE_EVERY === 0) { said += `\n\n${dialogue[locale].human}`; send({ type: "replace", text: said }); }
        if (flagged) await audit("safety.support_shown", null);
        const m = await asUser(user.id, (tx) => tx.message.create({ data: { sessionId: id, userId: user.id, author: "COMPANION", characterId: session.characterId, modeId, bodyEnc: user.vault.lock(said, "message") } }));
        if (action) send({ type: "action", action });
        send({ type: "done", id: m.id, source });
      } catch {
        // The session may have been deleted while the reply was being written.
        send({ type: "error" });
      }
      if (open) controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
});
