# Voice Saathi: demo script (about 2 minutes 50 seconds)

## Before you start

1. Run `docker compose up --build` and open http://localhost:3000 in Chrome.
2. Allow the microphone, turn the volume up, and check internet access.
3. Click **Demo dobara shuru karein** (Restart the demo) at the bottom, and keep the language on **Hinglish**.
4. Rehearse once. If the room is noisy, type the same sentence in the text box.

After each question, wait for the spoken reply to finish, then press the mic and answer. In Hinglish and Hindi modes your words may appear in Devanagari; that is expected.

## Script

| Time | Do and say | Expected on screen | Narration |
|---|---|---|---|
| 0:00–0:20 | Show the home screen. Click **Dobara suniye**. | Greeting, large mic, four cards | "Many parents own a smartphone but ask family for help with basic tasks. Voice Saathi lets them just say what they want." |
| 0:20–0:45 | Mic: **"Rahul ko phone lagao."** Then mic: **"Haan."** After a few seconds press **Call band karein**. | Rahul's profile, confirmation, ringing, timer, call ended | "It finds the contact and asks first. Nothing happens without a yes. The call is simulated." |
| 0:45–1:05 | Mic: **"Mujhe meri beti ko video call karni hai."** Press **Video call karein**, then **Mera camera dikhayein**, then end. | Daughter's profile, video screen, self view | "A natural sentence, not a fixed command. Voice or a big button can confirm." |
| 1:05–1:35 | Mic: **"Mera electricity bill pay kar do."** Listen. Mic: **"Haan."** | Ramesh Kumar, ₹850, due date, receipt with transaction ID | "The amount is read aloud before payment. This is a demo; no money moves." |
| 1:35–2:00 | Press **Ghar**. Mic: **"Mere bete ko message bhejo ki main ghar pahunch gaya hoon."** Then **"Haan, bhej do."** | Draft to Son, read aloud, delivered tick | "The user checks the exact words before anything is sent." |
| 2:00–2:25 | Select **हिन्दी**. Mic: **"पापा को वीडियो कॉल करो"**, then **"नहीं"**. Select **Hinglish**. Mic: **"Rahul ko call mat karo."** | Hindi screen and reply, cancelled; then "main yeh nahi karunga" | "Hindi, English and Hinglish. It also understands when the answer is no." |
| 2:25–2:45 | Mic: **"Aaj mausam kaisa hai."** Edit the text box under the warning to **"Priya ko call karo"** and send. Press **Cancel**. | "Aapki awaaz clear nahi aayi…", editable text, then confirmation | "When unsure, it does not guess. The user can repeat or correct the text." |
| 2:45–2:50 | Show the home screen. | History of the conversation | "Voice Saathi: your voice, your companion." |

## If something goes wrong

| Situation | Recovery |
|---|---|
| Speech is heard wrongly | Say it again, or edit the shown text. This also demonstrates the safety design. |
| No internet or mic blocked | Type the sentences, or tap the examples on the home screen |
| Bill shows "already paid" | Click **Demo dobara shuru karein** |
| Due date shows as passed | Expected after 30 November 2026; the sample date is in `src/data/bill.ts` |
