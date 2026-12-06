import type { Db, NotifLog } from "./types";
import type { EventKey } from "./settings";
import { uid } from "./utils";
import { addDays, dhaka, fmtDate, fmtHM } from "./time";

export const render = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// update() callback-এর ভেতরে চালানো হয়
export function notify(d: Db, phone: string, event: EventKey, vars: Record<string, string> = {}) {
  const s = d.settings;
  const user = d.users.find((u) => u.phone === phone);
  const text = render(s.templates[event] ?? "", { cutoff: fmtHM(s.cutoff), date: fmtDate(addDays(dhaka().date, 1)), ...vars });
  const at = Date.now();
  const push = (channel: string, status: string) => d.notifs.unshift({ id: uid("n"), phone, channel, event, text, at, status, read: false } as NotifLog);
  if (s.channels.onsite) push("onsite", "sent");
  if (s.channels.push && user?.notif.push) {
    push("push", "sent");
    if (d.device.phone === phone && "Notification" in window && Notification.permission === "granted") new Notification("আড়ৎ", { body: text });
  }
  if (s.channels.whatsapp) push("whatsapp", "queued");
  if (s.channels.sms) push("sms", "queued");
  if (d.notifs.length > 400) d.notifs.length = 400;
}

export async function askPush(): Promise<"granted" | "denied" | "default" | "unsupported"> {
  if (!("Notification" in window)) return "unsupported";
  return Notification.requestPermission();
}

export function downloadIcs(title: string, startMinutes: number, date: string, alertMin = 60) {
  const p = (n: number) => String(n).padStart(2, "0");
  const day = date.replace(/-/g, "");
  const start = `${day}T${p(Math.floor(startMinutes / 60))}${p(startMinutes % 60)}00`;
  const end = `${day}T${p(Math.floor((startMinutes + 15) / 60) % 24)}${p((startMinutes + 15) % 60)}00`;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aarot//BN", "BEGIN:VEVENT", `UID:${uid()}@aarot`, `DTSTAMP:${day}T000000Z`, `DTSTART;TZID=Asia/Dhaka:${start}`, `DTEND;TZID=Asia/Dhaka:${end}`,
    `SUMMARY:${title}`, "RRULE:FREQ=DAILY", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, `TRIGGER:-PT${alertMin}M`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "aarot-reminder.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}
