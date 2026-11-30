import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../src/i18n";
import { readAnswer } from "../src/nlu/answers";
import { parseCommand } from "../src/nlu/intent";
import { parseTime } from "../src/nlu/time";
import { tokenize } from "../src/nlu/tokens";

/** Monday 30 November 2026, 4:00 pm local time. */
const NOW = new Date(2026, 10, 30, 16, 0, 0).getTime();
const read = (text: string) => {
  const c = parseCommand(text, NOW);
  return { intent: c.intent, who: c.exact.map((p) => p.id), negated: c.negated, message: c.message };
};

describe("calls", () => {
  it.each([
    ["Rahul ko phone lagao", "call", "rahul"],
    ["Rahul ko call karo.", "call", "rahul"],
    ["Mujhe Rahul ko call karna hai.", "call", "rahul"],
    ["Rahul se baat karni hai", "call", "rahul"],
    ["I want to talk to Rahul", "call", "rahul"],
    ["Please call Priya", "call", "priya"],
    ["Can you ring Amit for me", "call", "amit"],
    ["राहुल को फ़ोन लगाओ", "call", "rahul"],
    ["अमित को कॉल करो", "call", "amit"],
    ["Papa ko video call karo.", "video_call", "papa"],
    ["Papa ko video call kar do.", "video_call", "papa"],
    ["Mujhe meri beti ko video call karni hai.", "video_call", "daughter"],
    ["video call my son", "video_call", "son"],
    ["मेरी बेटी को वीडियो कॉल करो", "video_call", "daughter"],
    ["पापा को वीडियोकॉल लगाओ", "video_call", "papa"],
    ["priya ko vedio call lagado", "video_call", "priya"],
    ["Rahul ko whatsapp call karo", "call", "rahul"],
  ])("%s", (text, intent, id) => {
    expect(read(text)).toMatchObject({ intent, who: [id], negated: false });
  });

  it("finds several names and leaves the choice to the user", () => {
    expect(read("Rahul aur Priya ko call karo").who).toEqual(["rahul", "priya"]);
  });

  it("only suggests near-miss names", () => {
    const command = parseCommand("Rahol ko call karo", NOW);
    expect(command.exact).toEqual([]);
    expect(command.similar.map((c) => c.id)).toEqual(["rahul"]);
  });

  it.each([
    "Rahul ko call mat karo", "Don't call Rahul", "Rahul ko phone nahi karna hai",
    "राहुल को कॉल मत करो", "do not video call Papa", "Rahul ko call na karo",
  ])("notices a refusal: %s", (text) => {
    expect(read(text).negated).toBe(true);
  });
});

describe("electricity bill", () => {
  it.each([
    ["Mera electricity bill check karo.", "check_bill"],
    ["Mera electricity bill pay kar do.", "pay_bill"],
    ["bijli ka bill bhar do", "pay_bill"],
    ["light bill kitna hai", "check_bill"],
    ["Pay my electricity bill", "pay_bill"],
    ["show my electricity bill", "check_bill"],
    ["मेरा बिजली का बिल चेक करो", "check_bill"],
    ["बिजली का बिल जमा करो", "pay_bill"],
    ["इलेक्ट्रिसिटी बिल पे कर दो", "pay_bill"],
    ["paani ka bill bharo", "other_bill"],
    ["mobile bill pay karo", "other_bill"],
  ])("%s", (text, intent) => {
    expect(read(text).intent).toBe(intent);
  });
});

describe("WhatsApp messages", () => {
  it.each([
    ["Mere bete ko message bhejo ki main ghar pahunch gaya hoon.", "son", "Main ghar pahunch gaya hoon."],
    ["Send a message to Rahul that I will be late", "rahul", "I will be late"],
    ["Message Priya saying happy birthday", "priya", "Happy birthday"],
    ["Message Amit: call me tonight", "amit", "Call me tonight"],
    ["Tell my daughter that I reached home", "daughter", "I reached home"],
    ["Rahul ko bolo ki mujhe call kare", "rahul", "Mujhe call kare"],
    ["Priya ko whatsapp karo ki Rahul aa raha hai", "priya", "Rahul aa raha hai"],
    ["Papa ko message bhejo ki bijli ka bill bhar diya", "papa", "Bijli ka bill bhar diya"],
    ["मेरे बेटे को मैसेज भेजो कि मैं घर पहुँच गया हूँ", "son", "मैं घर पहुँच गया हूँ"],
    ["बेटी को व्हाट्सऐप भेजो की खाना खा लेना", "daughter", "खाना खा लेना"],
    ["Son ko message bhejo ki main aaj nahi aaunga", "son", "Main aaj nahi aaunga"],
  ])("%s", (text, id, message) => {
    expect(read(text)).toEqual({ intent: "send_message", who: [id], negated: false, message });
  });

  it("asks for the text when none was said", () => {
    expect(read("Mere bete ko WhatsApp message bhejo.")).toMatchObject({ intent: "send_message", who: ["son"], message: null });
  });

  it("understands common mis-hearings", () => {
    expect(read("send massage to Rahul").intent).toBe("send_message");
  });
});

describe("other requests and unclear speech", () => {
  it.each([
    ["Open my contacts.", "open_contacts"],
    ["contacts dikhao", "open_contacts"],
    ["संपर्क खोलो", "open_contacts"],
    ["madad karo", "help"],
    ["mere reminders dikhao", "show_reminders"],
    ["aaj mausam kaisa hai", "unknown"],
    ["hmm acha woh", "unknown"],
    ["main theek hoon", "unknown"],
    ["Rahul", "unknown"],
    ["video dikhao", "unknown"],
    ["Rahul ko message aur call karo", "unknown"],
  ])("%s", (text, intent) => {
    expect(read(text).intent).toBe(intent);
  });
});

describe("reminder times", () => {
  const at = (text: string) => {
    const result = parseTime(tokenize(text), NOW);
    return result && new Date(result.at);
  };
  it.each([
    ["Kal subah 8 baje", 1, 8, 0],
    ["कल सुबह आठ बजे", 1, 8, 0],
    ["tomorrow at 6:30 pm", 1, 18, 30],
    ["aaj shaam saade paanch baje", 0, 17, 30],
    ["raat 9 baje", 0, 21, 0],
    ["5 baje", 0, 17, 0],
    ["subah 7 baje", 1, 7, 0],
    ["10 minute baad", 0, 16, 10],
    ["in 2 hours", 0, 18, 0],
    ["parso dopahar 1 baje", 2, 13, 0],
  ])("%s", (text, days, hour, minute) => {
    const expected = new Date(2026, 10, 30 + days, hour, minute);
    expect(at(text)).toEqual(expected);
  });

  it("returns nothing when no time was said", () => {
    expect(at("kal dawai leni hai")).toBeNull();
  });

  it("reads a whole reminder command", () => {
    const command = parseCommand("Kal subah 8 baje reminder laga do.", NOW);
    expect(command.intent).toBe("reminder");
    expect(new Date(command.reminderAt!).getHours()).toBe(8);
    expect(command.reminderTitle).toBe("");
    expect(parseCommand("Remind me tomorrow at 8 am to take medicine", NOW).reminderTitle).toBe("Take medicine");
  });
});

describe("yes and no", () => {
  it.each(["haan", "Haan ji", "haan kar do", "yes please", "ok", "theek hai", "हाँ", "जी हां", "call karo"])(
    "%s is yes for a call", (text) => expect(readAnswer(text, "voiceCall")).toBe("yes"));
  it.each(["nahi", "no", "cancel karo", "rehne do", "नहीं", "theek nahi hai", "haan nahi", "mat karo"])(
    "%s is no", (text) => expect(readAnswer(text, "payment")).toBe("no"));
  it.each(["karo", "kya", "haan Priya", "ji", "bill kitna hai", "accha dekhte hain"])(
    "%s does not confirm a payment", (text) => expect(readAnswer(text, "payment")).toBeNull());
  it("does not let 'video call karo' confirm a voice call", () => {
    expect(readAnswer("video call karo", "voiceCall")).toBeNull();
  });
});

describe("language packs", () => {
  it("understands every example sentence it shows", () => {
    for (const pack of Object.values(LANGUAGES)) {
      for (const example of pack.examples) expect(parseCommand(example, NOW).intent, example).not.toBe("unknown");
    }
  });
});
