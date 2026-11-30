// Settings and reminders stay on this device. Storage may be blocked, so every call is guarded.
import type { Reminder } from "./dialog/types";

export function load<T>(key: string, fallback: T, isValid: (value: unknown) => boolean): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(`voice-saathi:${key}`) ?? "null");
    return isValid(value) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`voice-saathi:${key}`, JSON.stringify(value));
  } catch {
    /* private mode: keep working without saving */
  }
}

export const isReminderList = (value: unknown) =>
  Array.isArray(value) && value.every((r: Partial<Reminder>) => typeof r?.id === "string" && typeof r.at === "number");
