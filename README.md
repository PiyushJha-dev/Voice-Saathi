# Voice Saathi

A voice-first smartphone assistant for elderly and digitally inexperienced people in India. It understands **Hindi, English and Hinglish**, reads every answer aloud, and never acts without a confirmation.

> Hackathon prototype. Calls, payments, WhatsApp messages and contacts are **simulated**. No real money moves and nothing is sent to anyone.

## Run it

You need Docker with Docker Compose, and an internet connection for the first build.

```bash
docker compose up --build
```

Open **http://localhost:3000** in Google Chrome. No `.env` file and no API key are needed.

### Without Docker

Node.js 22.12 or newer.

```bash
npm ci
npm run build
npm start            # http://localhost:3000
```

For development with live reload: `npm run dev` (http://localhost:5173).

## Try these

| Task | Hinglish | Hindi | English |
|---|---|---|---|
| Phone call | Rahul ko phone lagao | राहुल को फ़ोन लगाओ | Call Rahul |
| Video call | Mujhe meri beti ko video call karni hai | मेरी बेटी को वीडियो कॉल करो | Video call my daughter |
| Check bill | Mera electricity bill check karo | मेरा बिजली का बिल चेक करो | Check my electricity bill |
| Pay bill | Mera electricity bill pay kar do | बिजली का बिल भर दो | Pay my electricity bill |
| Message | Mere bete ko message bhejo ki main ghar pahunch gaya hoon | मेरे बेटे को मैसेज भेजो कि मैं घर पहुँच गया हूँ | Send a message to my son that I reached home |
| Reminder | Kal subah 8 baje reminder laga do | कल सुबह 8 बजे रिमाइंडर लगा दो | Remind me tomorrow at 8 am to take medicine |
| Contacts | Contacts dikhao | संपर्क खोलो | Open my contacts |
| Answer | Haan / Nahi | हाँ / नहीं | Yes / No |

Sentences do not have to match exactly. You can also type any of them, or tap the examples on the home screen.

Sample contacts: Rahul, Priya, Amit, Daughter, Son and Papa. Sample bill: Ramesh Kumar, ₹850, due 30 November 2026 (after that date the app says the due date has passed).

## Features

- Large central microphone, large text, high contrast, a "larger text" switch and spoken replies.
- Four action cards: phone call, video call, electricity bill, WhatsApp message.
- Simulated call and video-call screens with ringing, timer, end button and an optional local camera preview.
- Bill payment with a demo transaction ID and protection against paying twice.
- Message drafting, read-back, editing and simulated delivery.
- Reminders with relative and clock times ("10 minute baad", "kal shaam saade paanch baje").
- Conversation history, language switch (Hinglish, हिन्दी, English) and a typing fallback.

## Safety rules

1. Calls, payments, messages and reminders run only after a "yes" or a confirm button.
2. A spoken "yes" must consist only of agreeing words. Any "no" word cancels.
3. Voice results with confidence below 0.5 are ignored and shown for correction.
4. Refusals such as "Rahul ko call mat karo" are not executed.
5. Near-miss names ("Rahol") are only suggested; the user must choose.
6. Unrecognised speech gets: *"Aapki awaaz clear nahi aayi. Kripya dobara boliye."*
7. If a reminder rings while a question is open, that pending action is dropped.
8. Phone and consumer numbers are masked. Conversation history is cleared when the page is closed. Only reminders and settings are saved, on the device.

## Voice support and privacy

| Browser | Voice input | Typing |
|---|---|---|
| Chrome (desktop and Android) | Yes | Yes |
| Microsoft Edge | Usually | Yes |
| Safari | Varies by version and device settings | Yes |
| Firefox | No | Yes |

- Speech recognition uses the browser's Web Speech API. Some browsers, including Chrome, send audio to an online service for recognition, so it needs internet. Accuracy with accents depends on that engine.
- The microphone works only on `http://localhost` or over **HTTPS**. Opening the app from another device with `http://<ip-address>:3000` disables voice; use HTTPS for phones.
- Spoken replies use the voices installed on the device. For Hinglish, a Hindi voice is used when available.

## How it works

```
Mic ──► Web Speech API ──► tokenizer + multilingual lexicon ──► intent, contact, message, time
Text box ─────────────────►                                          │
                                                                     ▼
SpeechSynthesis ◄── language pack ◄── reply ◄── dialog engine (confirmation rules) ──► screen
```

| Path | Contents |
|---|---|
| `src/nlu/` | Rule-based understanding: spellings, contacts, times, intents, yes/no |
| `src/dialog/` | Pure state machine that enforces confirmation |
| `src/i18n/` | One language pack per language |
| `src/speech/` | Speech recognition hook and text-to-speech |
| `src/components/` | React screens |
| `src/data/` | Fictional contacts and bill |
| `server/` | Express static server and optional AI helper |
| `tests/` | Unit tests for understanding and safety |

Built with React, TypeScript, Vite, Lucide icons, the Mukta font (bundled), Node.js and Express.

### Adding a regional language

1. Add the language's spellings to `src/nlu/lexicon.ts` and name spellings to `src/data/contacts.ts`.
2. Add number words to `src/nlu/time.ts` if reminders should understand them.
3. Copy `src/i18n/en.ts`, translate it, and set `recognitionLang` (for example `mr-IN`).
4. Add its id to `LanguageId` and register it in `src/i18n/index.ts`; TypeScript will point out missing text.
5. Add test sentences to `tests/intent.test.ts`.

## Optional AI helper

The rules handle all primary features. If you also want help with unusual sentences:

```bash
cp .env.example .env     # then set AI_API_KEY
docker compose up --build
```

Any OpenAI-compatible endpoint works. It is called only when the rules do not understand a request; it receives that sentence and the sample contact names. The key stays on the server, and the AI can never confirm an action. Without a key the footer shows "Smart AI: key not set". The `.env` file is read by Docker Compose; for `npm start`, set the variables in your shell.

## Tests

```bash
npm test          # understanding and safety rules
npm run build     # type check and production build
```

## Limitations

- No real telephony, WhatsApp or payment integration.
- Understanding is rule-based, so very unusual phrasing may need to be repeated or typed.
- Reminders ring only while the app is open.
- The mic is press-to-talk; there is no wake word.

## Troubleshooting

| Problem | Fix |
|---|---|
| Port 3000 is already in use | Stop the other program using it, then run the command again |
| "Mic permission" message | Allow the microphone from the address-bar icon and reload |
| "Needs the internet" message | Check the connection, or type the command |
| No sound | Check the speaker button in the header and the device volume |

See also [DEMO_SCRIPT.md](https://youtu.be/4deGlNhL9WU) and [PITCH_DECK.md](https://github.com/PiyushJha-dev/Voice-Saathi/blob/main/Voice_Saathi_Pitch_Deck.pdf).
