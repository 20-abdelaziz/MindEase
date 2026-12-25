import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const read = (l: string) => JSON.parse(readFileSync(`messages/${l}.json`, "utf8"));
const shape = (v: unknown, at = ""): string[] =>
  Array.isArray(v) ? [`${at}[${v.length}]`, ...v.flatMap((x, i) => shape(x, `${at}.${i}`))]
    : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`)) : [at];
const holes = (v: unknown, at = ""): string[] => typeof v === "string"
  ? [...new Set([...v.matchAll(/\{(\w+)|<(\w+)>/g)].map((m) => `${at}:${m[1] ?? m[2]}`))].sort()
  : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => holes(x, `${at}.${k}`)) : [];
describe.each(["ar", "fr", "es"])("interface text in %s", (l) => {
  it("has exactly the same entries as English", () => expect(shape(read(l)).sort()).toEqual(shape(read("en")).sort()));
  it("uses the same placeholders", () => {
    const plural = (h: string[]) => h.filter((x) => !/library\.found|week\.(times|tally|wentDays)|mood\.days|relax\.minutes/.test(x));
    expect(plural(holes(read(l)))).toEqual(plural(holes(read("en"))));
  });
});
it("writes counts with the same digits on the server and in the browser", () => {
  // "#" follows the digits each system prefers for Arabic, which differ, so counts use {n}.
  for (const l of ["en", "ar", "fr", "es"]) expect(readFileSync(`messages/${l}.json`, "utf8")).not.toMatch(/plural,[^"]*#/);
});
