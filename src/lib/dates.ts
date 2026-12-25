import { INTL, type Locale } from "./locales";
export const showDate = (at: string | Date, locale: Locale, timeZone: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat(INTL[locale], { ...options, timeZone }).format(new Date(at));
export const FULL: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" };
export const SHORT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
export const STAMP: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
export const hourIn = (timeZone: string, at = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(at));
export const clockIn = (timeZone: string, at = new Date()) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(at);
export const minutes = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
