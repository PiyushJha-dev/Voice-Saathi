# Voice Saathi: pitch deck

---

## Slide 1: Problem

**A smartphone in the pocket, but help needed to use it**

- Everyday tasks are hidden behind small icons, English labels and many-step menus.
- Many older users are more comfortable speaking Hindi or a mix of Hindi and English than navigating apps.
- A wrong tap can mean calling the wrong person or paying the wrong amount, so some avoid trying.
- They depend on children or neighbours for calls, bills and messages, and lose independence.

*These are the observations behind our idea. User interviews are the next step to test them.*

---

## Slide 2: Solution

**Voice Saathi: say it, check it, confirm it**

- One large microphone replaces menus: "Papa ko video call karo."
- Every reply is shown in large text and spoken aloud.
- The assistant repeats what it will do and waits for "Haan" or a button.
- Unclear speech is never acted on; the user repeats or corrects it.
- Hindi, English and Hinglish, with room for regional languages.

---

## Slide 3: Target users and potential reach in India

**Primary users**

- People aged 55–75 who own a smartphone but have limited digital literacy.
- Parents and grandparents in middle-class households.

**People who bring it to them**

- Adult children, often living away, who set it up and want fewer "how do I do this?" calls.
- Senior-citizen clubs, resident welfare associations and digital-literacy NGOs.

**Potential**

- The need can arise wherever an older person has a smartphone and prefers speaking to typing.
- We have not yet sized the market. We will do so from official demographic and telecom data, together with our pilot results.

---

## Slide 4: Product demonstration and features

| Say | Voice Saathi does |
|---|---|
| "Rahul ko call karo" | Shows the contact, confirms, opens the call screen |
| "Beti ko video call karni hai" | Shows the profile, confirms, opens the video screen |
| "Bijli ka bill pay kar do" | Reads ₹850 and the due date, confirms, shows a receipt |
| "Bete ko message bhejo ki main ghar pahunch gaya hoon" | Drafts, reads back, sends after yes |
| "Kal subah 8 baje reminder laga do" | Confirms the time and rings while the app is open |

Safety: cancel at every step, understands "mat karo", masked numbers, no double payment.

*In this prototype all calls, payments and messages are simulated.*

---

## Slide 5: Technology and dependencies

- **Interface:** React, TypeScript, Vite, Lucide icons, bundled Mukta font.
- **Voice:** browser Web Speech API for input, SpeechSynthesis for replies.
- **Understanding:** our own rule-based engine for Devanagari and Roman script; no API key.
- **Safety:** a single dialog state machine, covered by automated tests.
- **Server and deployment:** Node.js, Express, Docker Compose on port 3000.
- **Optional:** any OpenAI-compatible model for unusual sentences, always followed by confirmation.

**Dependencies and risks:** recognition quality depends on the browser and microphone; Chrome's recognition needs internet; real services will need platform permissions and licensed partners.

---

## Slide 6: Business model and sustainability

**Hypotheses to test, not yet validated**

1. **Free core:** calling, messaging and reminders stay free for the elderly user.
2. **Family plan:** an optional paid subscription for adult children: shared setup, contact management and consent-based reminders.
3. **Institutional licences:** senior-living providers, NGOs and corporate social responsibility programmes sponsor access and training.
4. **Service partnerships:** bill payment only through licensed partners (for example via the Bharat Bill Payment System), with transparent terms.

**Principles:** no selling of personal data and no advertising that could mislead elderly users. On-device and rule-based processing keeps running costs low.

---

## Slide 7: Launch strategy and first users

1. **Weeks 1–2:** interview and observe 10 elderly users from our own families and neighbourhoods, with consent.
2. **Weeks 3–6:** pilot with 25–50 users through a senior-citizen club or resident welfare association.
3. **Onboarding:** a family member sets up contacts; a short in-person session teaches "press, speak, confirm".
4. **Spread:** referrals between families, community demonstrations and NGO volunteers.

**Measures of success:** tasks completed without help, repeats needed per task, wrong actions (target: zero), and weekly return use.

---

## Slide 8: Expected impact and roadmap

**Expected impact**

- More independence for everyday tasks.
- More frequent contact with family.
- Fewer mistakes, because every action is read back and confirmed.

**Roadmap**

| Stage | Plan |
|---|---|
| Now | Web prototype with four modules, reminders and three language modes |
| Next | Android app using real call and messaging hand-off, with user permission |
| Then | Marathi, Bengali, Tamil, Telugu and other languages; better offline recognition |
| Later | Licensed bill payment, trusted-family assistance and scam warnings |

**Our ask:** mentors in accessibility and payments, and introductions to a community willing to pilot.
