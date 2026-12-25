import { getTranslations } from "next-intl/server";
import { ApiError, api } from "@/lib/api";
import { env } from "@/lib/env";
import { dayOf } from "@/lib/insights";

/** A daily calendar reminder. The wording is neutral, since calendars are often shared. */
export const GET = api({}, async ({ user }) => {
  const time = user.preferences.reminderTime;
  if (!time) throw new ApiError(404, "not_found");
  const t = await getTranslations("reminder");
  const day = dayOf(new Date(), "UTC").replaceAll("-", "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MindEase//Reminder//EN", "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@mindease`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${day}T${time.replace(":", "")}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY", `SUMMARY:${t("calendar")}`, `URL:${env().APP_URL}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${t("calendar")}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ];
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="reminder.ics"', "Cache-Control": "no-store" } });
});
