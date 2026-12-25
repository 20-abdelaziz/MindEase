import data from "@content/helplines.json";
export type Helpline = (typeof data)[number];
const US = /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Boise|Juneau|Indiana|Kentucky)|^Pacific\/Honolulu/;
/** The person's own country first, guessed from the time zone their browser reports. Everything stays listed. */
export function helplines(timeZone: string): Helpline[] {
  const home = US.test(timeZone) ? "US" : ({ "Africa/Cairo": "EG", "Europe/London": "GB", "Europe/Dublin": "GB", "Europe/Paris": "FR", "Europe/Madrid": "ES", "Atlantic/Canary": "ES" } as Record<string, string>)[timeZone];
  return [...data].sort((a, b) => Number(b.country === home) - Number(a.country === home));
}
