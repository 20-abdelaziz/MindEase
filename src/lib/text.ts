/** Lower-cases, drops accents and Arabic diacritics, and unifies Arabic letter forms for matching. */
export const normalise = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
/** Word-start match, so "sad" does not match "crusade". Endings stay free because languages inflect,
 *  and short Arabic prefixes (and, so, with, for, the) may be attached to the word. */
export const mentions = (text: string, phrase: string) =>
  new RegExp(`(^| )(?:[وفبلك]?(?:ال)?)?${phrase}`, "u").test(text);
