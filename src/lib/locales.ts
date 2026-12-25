export const LOCALES = ["en", "ar", "fr", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ar: "العربية", fr: "Français", es: "Español" };
/** Arabic keeps Latin digits, as in the approved design. */
export const INTL: Record<Locale, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn", fr: "fr-FR", es: "es-ES" };
export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
export const dirOf = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const CHARACTER_IDS = ["spongebob", "conan", "ben", "kim"] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];
export const MODE_IDS = ["listening", "advice", "guided"] as const;
export type ModeId = (typeof MODE_IDS)[number];
/** Three visual styles over the same pages. */
export const LOOKS = ["premium", "calm", "playful"] as const;
export type Look = (typeof LOOKS)[number];
export const RESOURCES = [["/sessions", "sessions"], ["/library", "library"], ["/relax", "relax"]] as const;
