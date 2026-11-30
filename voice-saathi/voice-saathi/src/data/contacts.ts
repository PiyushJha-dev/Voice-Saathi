import type { LanguageId } from "../i18n/types";

export interface Contact {
  id: string;
  name: Record<LanguageId, string>;
  relation: Record<LanguageId, string>;
  /** Only the last digits are kept and shown, so no full number is ever exposed. */
  lastDigits: string;
  color: string;
  /** Words that mean this person, in Latin and Devanagari script. */
  aliases: string[];
}

const same = (latin: string, hindi: string): Record<LanguageId, string> => ({ hinglish: latin, en: latin, hi: hindi });
const relation = (hinglish: string, hi: string, en: string) => ({ hinglish, hi, en });

/** Fictional sample contacts for the demo. */
export const CONTACTS: Contact[] = [
  {
    id: "rahul", name: same("Rahul", "राहुल"), relation: relation("Dost", "दोस्त", "Friend"),
    lastDigits: "1201", color: "#1d5fa7", aliases: ["rahul", "raahul", "rahulji", "राहुल"],
  },
  {
    id: "priya", name: same("Priya", "प्रिया"), relation: relation("Padosi", "पड़ोसी", "Neighbour"),
    lastDigits: "3402", color: "#9a3670", aliases: ["priya", "pria", "priyaji", "प्रिया"],
  },
  {
    id: "amit", name: same("Amit", "अमित"), relation: relation("Bhatija", "भतीजा", "Nephew"),
    lastDigits: "5603", color: "#6b4aa0", aliases: ["amit", "ameet", "amitji", "अमित"],
  },
  {
    id: "daughter", name: { hinglish: "Daughter", en: "Daughter", hi: "बेटी" }, relation: relation("Beti", "बेटी", "Your daughter"),
    lastDigits: "7804", color: "#b0482b", aliases: ["daughter", "beti", "bitiya", "बेटी", "बिटिया"],
  },
  {
    id: "son", name: { hinglish: "Son", en: "Son", hi: "बेटा" }, relation: relation("Beta", "बेटा", "Your son"),
    lastDigits: "9005", color: "#136f3e", aliases: ["son", "beta", "bete", "बेटा", "बेटे"],
  },
  {
    id: "papa", name: same("Papa", "पापा"), relation: relation("Pitaji", "पिताजी", "Father"),
    lastDigits: "2406", color: "#7a5a12", aliases: ["papa", "pappa", "pitaji", "dad", "father", "पापा", "पिताजी"],
  },
];

export const findContact = (id: string): Contact => CONTACTS.find((c) => c.id === id) ?? CONTACTS[0];
