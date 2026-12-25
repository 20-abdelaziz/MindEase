// Loads characters, support modes and the library. Safe to run again after editing content/.
import "./env.mjs";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), "utf8"));

function source(ref, medline, retrieved) {
  const pd = { licence: "Public domain (U.S. government work)", licenceUrl: null, retrieved };
  if (ref.startsWith("mp:")) return { name: "MedlinePlus.gov, U.S. National Library of Medicine", url: medline[ref.slice(3)].url, ...pd };
  if (ref === "nimh") return { name: "National Institute of Mental Health (NIMH)", url: "https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health", ...pd };
  if (ref === "cdc") return { name: "CDC, Social Connection", url: "https://www.cdc.gov/social-connectedness/about/index.html", ...pd };
  if (ref === "niosh") return { name: "CDC / NIOSH, Risk Factors for Stress and Burnout", url: "https://www.cdc.gov/niosh/healthcare/risk-factors/stress-burnout.html", ...pd };
  // Adapted Open Government Licence material: the licensor asks for this exact statement
  // and asks not to be named as the source of an adaptation.
  if (ref.startsWith("ogl:")) return { name: "Contains public sector information licensed under the Open Government Licence v3.0.", url: null, licence: "OGL v3.0", licenceUrl: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", retrieved };
  throw new Error(`Unknown source ${ref}`);
}

export async function seed(url) {
  const db = new PrismaClient({ datasourceUrl: url });
  const medline = read("medlineplus.json");
  try {
    for (const m of read("modes.json")) {
      const data = { position: m.position, promptRules: m.promptRules, texts: m.texts };
      await db.supportMode.upsert({ where: { id: m.id }, create: { id: m.id, ...data }, update: data });
    }
    const cast = read("characters.json");
    for (const c of cast) {
      const data = { position: c.position, voice: c.voice, promptStyle: c.promptStyle };
      await db.character.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
      for (const [locale, text] of Object.entries(c.i18n))
        await db.characterPersonality.upsert({ where: { characterId_locale: { characterId: c.id, locale } }, create: { characterId: c.id, locale, ...text }, update: text });
    }
    for (const [i, t] of read("library.json").entries()) {
      const top = { position: i + 1, sources: t.sources.map((s) => source(s, medline.topics, medline.retrieved)) };
      await db.libraryTopic.upsert({ where: { slug: t.slug }, create: { slug: t.slug, ...top }, update: top });
      for (const [locale, a] of Object.entries(t.i18n)) {
        const official = t.mp.map((n) => medline.topics[n]).find((x) => x.locale === locale);
        const words = [a.summary, ...a.signs, ...a.coping, ...a.help, ...(official?.blocks.map((b) => b.text) ?? [])].join(" ").split(/\s+/).length;
        const data = {
          title: a.title, summary: a.summary, keywords: a.keywords,
          body: { signs: a.signs, coping: a.coping, help: a.help },
          reference: official ?? undefined, minutes: Math.max(1, Math.round(words / 200)),
        };
        await db.libraryArticle.upsert({ where: { topicSlug_locale: { topicSlug: t.slug, locale } }, create: { topicSlug: t.slug, locale, ...data }, update: data });
      }
    }
  } finally { await db.$disconnect(); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await seed(process.env.DIRECT_DATABASE_URL);
  console.log("Characters, support modes and library are up to date.");
}
