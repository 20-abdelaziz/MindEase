// Downloads the official MedlinePlus health topics file (U.S. National Library of
// Medicine) and keeps the topic summaries MindEase uses, in English and Spanish.
// Summaries are public domain; NLM asks reusers to credit MedlinePlus.gov.
// Terms: https://medlineplus.gov/about/using/usingcontent/
import { readFileSync, writeFileSync } from "node:fs";

const wanted = JSON.parse(readFileSync("content/library.json", "utf8")).flatMap((t) => [...t.mp, ...t.sources.filter((s) => s.startsWith("mp:")).map((s) => s.slice(3))]);
const page = await (await fetch("https://medlineplus.gov/xml.html")).text();
const file = page.match(/https:\/\/medlineplus\.gov\/xml\/mplus_topics_\d{4}-\d{2}-\d{2}\.xml/)?.[0];
if (!file) throw new Error("Could not find the current MedlinePlus file.");
const xml = await (await fetch(file)).text();

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
// Turns the summary markup into plain, typed blocks so no outside HTML is ever rendered.
function toBlocks(html) {
  const clean = (s) => decode(s.replace(/<[^>]+>/g, " ")).replace(/&nbsp;/g, " ").replace(/\s+/g, " ").replace(/ ([.,;:)])/g, "$1").trim();
  const blocks = [];
  for (const m of html.matchAll(/<(h[2-4]|p|li)\b[^>]*>([\s\S]*?)(?=<\/\1>|<ul|<ol|<li)/g)) {
    const text = clean(m[2]);
    if (text) blocks.push({ kind: m[1] === "li" ? "item" : m[1] === "p" ? "text" : "heading", text });
  }
  return blocks;
}

const topics = {};
for (const m of xml.matchAll(/<health-topic ([^>]*)>([\s\S]*?)<\/health-topic>/g)) {
  const attr = (n) => decode(m[1].match(new RegExp(`${n}="([^"]*)"`))?.[1] ?? "");
  const title = attr("title");
  if (!wanted.includes(title)) continue;
  const summary = decode(m[2].match(/<full-summary>([\s\S]*?)<\/full-summary>/)?.[1] ?? "");
  // Some summaries carry a credit line for another NIH institute; it is kept as text.
  topics[title] = { url: attr("url"), locale: attr("language") === "Spanish" ? "es" : "en", blocks: toBlocks(summary) };
}
const missing = wanted.filter((t) => !topics[t]);
if (missing.length) throw new Error(`Missing topics: ${missing.join(", ")}`);
writeFileSync("content/medlineplus.json", JSON.stringify({ file, retrieved: new Date().toISOString().slice(0, 10), topics }, null, 1));
console.log(`Imported ${Object.keys(topics).length} topics from ${file}`);
