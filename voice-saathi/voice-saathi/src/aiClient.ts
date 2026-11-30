// Talks to the optional AI route of our own server. The browser never holds an API key.
import { CONTACTS } from "./data/contacts";

export interface AiAnswer {
  intent: string;
  contactId: string | null;
  message: string | null;
}

export async function fetchAiEnabled(): Promise<boolean> {
  try {
    const response = await fetch("/api/config");
    return response.ok && (await response.json()).aiEnabled === true;
  } catch {
    return false;
  }
}

export async function askAi(text: string): Promise<AiAnswer | null> {
  try {
    const response = await fetch("/api/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, contacts: CONTACTS.map((c) => ({ id: c.id, name: c.name.en })) }),
    });
    return response.ok ? ((await response.json()) as AiAnswer) : null;
  } catch {
    return null;
  }
}
