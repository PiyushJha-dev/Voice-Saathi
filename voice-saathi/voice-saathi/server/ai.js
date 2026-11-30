// Optional AI layer (any OpenAI-compatible chat API). It is only asked about commands the
// built-in rules could not understand, and it can never confirm an action.
const INTENTS = ["call", "video_call", "pay_bill", "check_bill", "send_message", "open_contacts", "unknown"];

export function readAiConfig(env) {
  const apiKey = (env.AI_API_KEY || "").trim();
  return {
    enabled: apiKey.length > 0,
    apiKey,
    baseUrl: (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
    model: env.AI_MODEL || "gpt-4o-mini",
  };
}

export function validateInterpretBody(body) {
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const contacts = Array.isArray(body?.contacts)
    ? body.contacts.filter((c) => typeof c?.id === "string" && typeof c?.name === "string").slice(0, 20)
    : [];
  return text && text.length <= 300 ? { text, contacts } : null;
}

export function buildAiRequest(model, { text, contacts }) {
  const system = [
    "You classify one voice command from an elderly user in India (Hindi, English or Hinglish).",
    `Reply with JSON only: {"intent": one of ${INTENTS.join("|")}, "contactId": string or null, "message": string or null}.`,
    `Contacts: ${contacts.map((c) => `${c.id}=${c.name}`).join(", ")}.`,
    "Use intent unknown if unsure or if the user says not to do something.",
  ].join(" ");
  return {
    model,
    temperature: 0,
    messages: [
      { role: "system", content: system },
      { role: "user", content: text },
    ],
  };
}

// Never trust model output: only known intents and known contacts pass through.
export function parseAiAnswer(content, { contacts }) {
  const unknown = { intent: "unknown", contactId: null, message: null };
  try {
    const json = JSON.parse(String(content).replace(/^```(?:json)?|```$/g, "").trim());
    if (!INTENTS.includes(json.intent)) return unknown;
    const contactId = contacts.some((c) => c.id === json.contactId) ? json.contactId : null;
    const message = typeof json.message === "string" ? json.message.slice(0, 300).trim() || null : null;
    return { intent: json.intent, contactId, message };
  } catch {
    return unknown;
  }
}
