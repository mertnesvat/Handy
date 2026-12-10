# Speech improvements: plan and decision log

Living doc. Every decision gets a date. Open questions stay here until answered.

## The features

### 1. Speech Coach (main)

After a meeting, Handy tells me:

- a summary of what **I** said
- clearer or simpler ways to say what I explained badly, and where I repeated myself
- grammar mistakes, with the fix
- which mistakes I **keep** making across sessions, so I can change the habit

### 2. Friends mode (fun)

Record a 20–30 min WhatsApp call with friends (often in Turkish), then:

- translate and summarize what we talked about, and pull out the interesting bits
- ask fun questions: who won the argument, IQ guesses, ...
- generate character prompts for each of us from the talk

### 3. Practice (learn)

Pick a speaking framework, get a random everyday topic, talk for one minute, and get feedback on how well I followed the framework. For everyday talk with friends and family as well as work, and to learn the frameworks themselves.

## What Handy already has (checked 2026-12-09)

- **File transcription:** drop an m4a/mp3/mp4/mov/wav/opus file into History; it runs as a background job in chunks. No length cap found.
- **Dictation recording:** no length cap in the code; long audio is decoded in chunks (`long_form_chunking`).
- **LLM post-processing:** OpenAI, Anthropic, OpenRouter, Groq, Cerebras, local (Ollama via "custom") and Apple Intelligence, with custom prompts. The result is saved on the History entry. Anthropic output is capped at 4096 tokens.
- **History:** SQLite with transcript, post-processed text and language for each entry.
- **Microphone only:** no system-audio capture and no speaker labels. Diarization models exist in the catalog, but Handy only loads `asr` models.

## Constraints found

- On a call with headphones, friends' voices never reach the mic. _(Handled by the speaker-mode decision below.)_
- No speaker labels: the transcript is one stream of text. The AI has to work out who said what, so saying names helps. Recording two separate tracks (mic + call audio) would fix this, but we dropped it to avoid building system-audio capture.
- Upstream (cjpais/Handy) has a feature freeze, so this lives in the fork. Keep new code in new modules so pulling from upstream stays easy.
- Filler-word removal is on by default and runs during transcription (`transcription.rs`), so History text has already lost the "um / you know" that a coach should see. Whisper also tidies speech a little on its own. Coach sessions need the raw text.
- Recording friends: tell them. In Turkey, recording a private conversation you're part of without the others' consent is an offence (TCK 133/2).

## Decisions

- 2026-12-09: Work happens on branch `mertnesvat/speech-improvements`. _(decided)_
- 2026-12-09: Build Feature 1 first; Feature 2 reuses its pipeline (long recording → transcript → LLM). _(decided)_
- 2026-12-09: The coach learns from **meetings only**, not everyday dictations. _(decided)_
- 2026-12-09: Start and stop from the **menu bar** (tray): "Start Meeting Recording" / "Stop Meeting Recording". Friends mode gets its own item later. _(decided)_
- 2026-12-09: **Microphone only, no system-audio capture.** For calls, put the phone or the Mac on speaker so the mic hears everyone. The AI guesses who said what from context, which is good enough for the fun feature. _(decided)_
- 2026-12-09: In meetings, wear headphones so the mic, and the coach, hear only me. _(proposed)_
- 2026-12-09: Calls made while building (Claude, not yet confirmed by me):
  - A report after each meeting. Recurring mistakes come from comparing with the last 5 reports, with no separate habits table.
  - The coach uses the AI provider and model from **Post Process** settings. Apple Intelligence is refused (its context is too small for a meeting).
  - No overlay, no mute and no Escape-to-cancel during a meeting. The tray shows Stop instead of Cancel, so to throw a meeting away, stop it and delete the entry.
  - Meetings never get deleted by the History limit.
  - The report is in English, shown in History above the transcript.
- 2026-12-09: Friends mode calls (Claude, not yet confirmed by me):
  - A second menu-bar item, "Start Friends Call Recording". It records just like a meeting: quietly, and Stop replaces Cancel.
  - The recap is in English, with these sections: In short · What we talked about · Best moments (with the original Turkish when the wording is the joke) · Who won the argument · IQ guesses (marked as a joke) · Characters (a sketch and an image prompt per person, based on personality, never looks).
  - Each call stands alone, with no comparison to earlier calls.
  - The transcript uses my language setting (Auto at the moment), so Turkish stays Turkish and the AI translates it.
  - Meetings and friends calls share one module, `src-tauri/src/session.rs`. Both prompts are in it.
- 2026-12-10: Practice, from the conversation _(decided)_:
  - It lives on its own **Practice** page in the app, not in the menu bar.
  - I pick the framework **before** I speak, and its steps stay on screen. A "How it works" fold explains each step.
  - Six frameworks: PREP, STAR, What? So what? Now what?, BLUF, SCQA, Past–Present–Future. PAS, BAB, Hook–Story–Offer and Monroe's are left out because they're for selling.
  - It stops by itself at 1:00, and I can stop early.
  - The feedback covers structure and clarity, not grammar, and rewrites my answer in the framework. I can answer in English or Turkish; the feedback is in English.
- 2026-12-10: Practice calls (Claude, not yet confirmed by me):
  - The AI writes each topic, so it fits the framework (an opinion for PREP, a story for STAR). A random everyday theme (family, food, money…) keeps topics varied. Asking for a topic needs the Post Process provider, like the feedback does.
  - Each practice is saved in History as "Practice", with its framework and topic, so it can be re-run from there.
  - Practices keep filler words, so the feedback can mention them.
  - While a practice records, the menu bar keeps Cancel (no Stop item); the page has Stop.
  - The code is in `src-tauri/src/practice.rs` (frameworks, prompts, timer) and `src/components/settings/practice/`.

## Open questions

1. ~~Where do meetings and calls happen?~~ Answered: Mac app or phone, on speaker. Mic only.
2. ~~Should the coach also learn from my everyday dictations?~~ Answered: meetings only.
3. ~~When do I want feedback?~~ Built as a report after each meeting; a weekly digest can come later.
4. Which LLM? Nothing is set up in Post Process yet, so pick a provider, model and key there.

## Status

- [x] Feature 1, meeting coach: built on this branch. Plan: `docs/superpowers/plans/2026-12-09-meeting-coach.md`.
- [ ] Feature 1: try a real meeting (quit the installed Handy, then `bun run tauri dev`) and tune the prompt in `src-tauri/src/session.rs`.
- [x] Feature 2, friends mode: built on this branch. Plan: `docs/superpowers/plans/2026-12-09-friends-mode.md`.
- [ ] Feature 2: try a real call on speaker and tune `friends_prompt` in `src-tauri/src/session.rs`.
- [x] Feature 3, practice: built on this branch. Plan: `docs/superpowers/plans/2026-12-10-practice-mode.md`.
- [ ] Feature 3: try a few practices and tune `topic_prompt` and `feedback_prompt` in `src-tauri/src/practice.rs`.
- [ ] Later, maybe: ask your own questions about a call or meeting from History.
- [ ] Later, maybe: track practice results over time (which steps I keep missing).

## Known limits (v1)

- The whole meeting is held in memory until Stop. Quitting Handy mid-meeting loses it.
- Dictation is blocked while a meeting records (one microphone recording at a time).
- History shows "Transcribing 100%" while the AI writes the report (about 30–60 s).
- Analysis errors (such as no provider set) show as "Transcribed Without Post-Processing", with the reason in English. A failed re-run keeps the previous report.
- A meeting with a silent mic, or with less than 3 s of speech, isn't saved. A notice says why.
- The dev build and the installed Handy share one History, because both use `com.pais.handy`. Meetings are saved with the source name "Meeting", so the installed app's retention leaves them alone too.
- Friends calls have no speaker labels. The AI works out who said what from names and context, so saying names during the call helps.
- A friends recap translates the highlights, not the whole call. A full translation of 30 minutes wouldn't fit in one reply (Anthropic replies are capped at 4096 tokens).
- If the language setting is changed from Auto to English, a Turkish call gets transcribed as broken English.
- A practice compares nothing with earlier practices yet; each one stands alone.
- Topics are written by the AI, so they need the Post Process provider and take a few seconds each.
- A practice recorded right after a long meeting waits for that meeting to finish transcribing; the page shows "Listening back..." until then.
- In a rare race (a shortcut pressed while Handy finishes another recording), the page can stay on "Starting..." until Handy restarts.
- The coach only sees what the speech model wrote. A small model like Qwen3-ASR 0.6B makes its own mistakes, and the coach is told not to blame you for them.
