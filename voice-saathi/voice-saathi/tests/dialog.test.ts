import { describe, expect, it } from "vitest";
import { chooseGuess, initialState, step } from "../src/dialog/engine";
import type { DialogEvent, DialogState } from "../src/dialog/types";
import { LANGUAGES, renderReply } from "../src/i18n";

const NOW = new Date(2026, 10, 30, 16, 0, 0).getTime();
const say = (text: string, confidence: number | null = 0.9): DialogEvent =>
  ({ type: "utterance", text, confidence, source: "voice", now: NOW, seed: 0.5 });
const run = (...events: DialogEvent[]) => events.reduce(step, initialState());
const english = (state: DialogState) => renderReply(state.reply, LANGUAGES.en);

describe("confirmation before every action", () => {
  it("calls only after yes, then ends the call", () => {
    let state = run(say("Rahul ko call karo"));
    expect(state.view).toMatchObject({ name: "confirmCall", contactId: "rahul", kind: "voice" });
    state = step(state, say("haan"));
    expect(state.view.name).toBe("inCall");
    state = step(state, { type: "endCall", now: NOW + 65_000 });
    expect(state.view.name).toBe("home");
    expect(english(state)).toContain("1 min 5 sec");
  });

  it("pays the bill once, with a demo transaction ID", () => {
    let state = run(say("Mera electricity bill pay kar do"));
    expect(state.view).toEqual({ name: "bill", stage: "confirm" });
    expect(state.receipt).toBeNull();
    expect(english(state)).toContain("850 rupees");
    expect(english(state)).toContain("Today is the last day");
    state = step(state, { type: "confirm", now: NOW, seed: 0.123456 });
    expect(state.receipt?.transactionId).toBe("DEMO-20261130-123456");
    const again = step(state, say("bijli bill bharo"));
    expect(again.reply.key).toBe("alreadyPaid");
    expect(step(again, { type: "confirm", now: NOW, seed: 0.9 }).receipt).toEqual(state.receipt);
  });

  it("sends a message only after confirmation", () => {
    let state = run(say("Mere bete ko message bhejo ki main ghar pahunch gaya hoon"));
    expect(state.view).toMatchObject({ name: "confirmMessage", contactId: "son", body: "Main ghar pahunch gaya hoon" });
    state = step(state, say("haan bhej do"));
    expect(state.view.name).toBe("messageSent");
  });

  it("collects the message text and lets the user change it", () => {
    let state = run(say("Priya ko whatsapp message bhejo"), say("kal milte hain"));
    expect(state.view).toMatchObject({ name: "confirmMessage", body: "Kal milte hain" });
    state = step(step(state, say("message badlo")), say("parso milenge"));
    expect(state.view).toMatchObject({ name: "confirmMessage", body: "Parso milenge" });
  });

  it("saves a reminder, asking for the time if it is missing", () => {
    let state = run(say("kal reminder laga do"));
    expect(state.view.name).toBe("askTime");
    state = step(state, say("subah 8 baje"));
    expect(state.view).toMatchObject({ name: "confirmReminder", at: new Date(2026, 11, 1, 8).getTime() });
    state = step(state, say("haan"));
    expect(state.reminders).toHaveLength(1);
    const rung = step(state, { type: "reminderDue", id: state.reminders[0].id, now: NOW });
    expect(rung.alert).not.toBeNull();
    expect(step(rung, { type: "reminderDue", id: state.reminders[0].id, now: NOW })).toBe(rung);
  });

  it("ignores a confirm when nothing is pending", () => {
    const state = initialState();
    expect(step(state, { type: "confirm", now: NOW, seed: 0.1 })).toBe(state);
  });
});

describe("safety", () => {
  it.each([["nahi"], ["cancel"], ["rehne do"], ["नहीं"]])("'%s' cancels a payment", (word) => {
    const state = run(say("bijli ka bill bharo"), say(word));
    expect(state.view.name).toBe("home");
    expect(state.receipt).toBeNull();
  });

  it("does nothing with low-confidence speech and offers correction", () => {
    const state = run(say("Rahul ko call karo", 0.2));
    expect(state.view.name).toBe("home");
    expect(state.unclear).toEqual({ heard: "Rahul ko call karo", reason: "confidence" });
    expect(renderReply(state.reply, LANGUAGES.hinglish)).toBe("Aapki awaaz clear nahi aayi. Kripya dobara boliye.");
  });

  it("does not accept a mumbled yes", () => {
    const state = run(say("bijli ka bill bharo"), say("haan", 0.3));
    expect(state.view).toEqual({ name: "bill", stage: "confirm" });
    expect(state.receipt).toBeNull();
  });

  it("stays on the question when the answer is unrelated", () => {
    const state = run(say("bijli ka bill bharo"), say("aaj garmi hai"));
    expect(state.reply.key).toBe("sayYesNo");
    expect(state.receipt).toBeNull();
  });

  it("drops a waiting payment when a reminder rings, so 'ok' cannot pay it", () => {
    let state = run(say("1 minute baad yaad dilao"), say("haan"), say("bijli ka bill bharo"));
    state = step(state, { type: "reminderDue", id: state.reminders[0].id, now: NOW + 60_000 });
    state = step(state, say("theek hai"));
    expect(state.view.name).toBe("home");
    expect(state.receipt).toBeNull();
  });

  it("replaces a pending action without running it", () => {
    const state = run(say("bijli ka bill bharo"), say("Priya ko call karo"));
    expect(state.view).toMatchObject({ name: "confirmCall", contactId: "priya" });
    expect(state.receipt).toBeNull();
  });

  it("refuses when the user says not to", () => {
    expect(run(say("Rahul ko call mat karo")).reply.key).toBe("notDoing");
  });

  it("asks which person when unsure", () => {
    expect(run(say("call karo")).view.name).toBe("pick");
    const state = run(say("Rahol ko call karo"));
    expect(state.view).toMatchObject({ name: "pick", similar: true, ids: ["rahul"] });
    expect(step(state, say("pehla")).view.name).toBe("confirmCall");
  });

  it("never lets a late or AI answer act during a question", () => {
    const state = run(say("bijli ka bill bharo"));
    const ai: DialogEvent = { type: "aiResult", heard: "x", intent: "pay_bill", contactId: null, message: null, now: NOW };
    expect(step(state, ai)).toBe(state);
    const home = run(say("nani se milwao"));
    expect(step(home, { ...ai, heard: "nani se milwao", intent: "call", contactId: "papa" }).view.name).toBe("confirmCall");
  });
});

describe("choosing between speech guesses", () => {
  const guesses = [{ transcript: "ra hull co", confidence: 0.8 }, { transcript: "Rahul ko call karo", confidence: 0 }];
  it("uses a later guess if the first means nothing", () => {
    expect(chooseGuess(guesses, { name: "home" }, NOW).transcript).toBe("Rahul ko call karo");
  });
  it("uses only the first guess when answering a question", () => {
    expect(chooseGuess(guesses, { name: "bill", stage: "confirm" }, NOW)).toBe(guesses[0]);
  });
});
