# Speech improvements: plan and decision log

Living doc. Every decision gets a date. Open questions stay here until answered.

## The two features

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

## What Handy already has (checked 2026-12-09)

- **File transcription:** drop an m4a/mp3/mp4/mov/wav/opus file into History; it runs as a background job in chunks. No length cap found.
- **Dictation recording:** no length cap in the code; long audio is decoded in chunks (`long_form_chunking`).
- **LLM post-processing:** OpenAI, Anthropic, OpenRouter, Groq, Cerebras, local (Ollama via "custom") and Apple Intelligence, with custom prompts. The result is saved on the History entry. Anthropic output is capped at 4096 tokens.
- **History:** SQLite with transcript, post-processed text and language for each entry.
- **Microphone only:** no system-audio capture and no speaker labels. Diarization models exist in the catalog, but Handy only loads `asr` models.

## Constraints found

- On a call with headphones, friends' voices never reach the mic. *(Handled by the speaker-mode decision below.)*
- No speaker labels: the transcript is one stream of text. The AI has to work out who said what, so saying names helps. Recording two separate tracks (mic + call audio) would fix this, but we dropped it to avoid building system-audio capture.
- Upstream (cjpais/Handy) has a feature freeze, so this lives in the fork. Keep new code in new modules so pulling from upstream stays easy.
- Filler-word removal is on by default and runs during transcription (`transcription.rs`), so History text has already lost the "um / you know" that a coach should see. Whisper also tidies speech a little on its own. Coach sessions need the raw text.
- Recording friends: tell them. In Turkey, recording a private conversation you're part of without the others' consent is an offence (TCK 133/2).

## Decisions

- 2026-12-09: Work happens on branch `mertnesvat/speech-improvements`. *(proposed)*
- 2026-12-09: Build Feature 1 first; Feature 2 reuses its pipeline (long recording → transcript → LLM). *(proposed)*
- 2026-12-09: **Microphone only, no system-audio capture.** For calls, put the phone or the Mac on speaker so the mic hears everyone. The AI guesses who said what from context, which is good enough for the fun feature. *(decided)*
- 2026-12-09: In meetings, wear headphones so the mic, and the coach, hear only me. *(proposed)*

## Open questions

1. ~~Where do meetings and calls happen?~~ Answered: Mac app or phone, on speaker. Mic only.
2. Should the coach also learn from my everyday dictations, or only from meetings?
3. When do I want feedback: a report after each meeting, a weekly "habits" digest, or both?
4. Which LLM: cloud (better Turkish, but friends' talk leaves the machine) or local?

## Next steps

- [ ] Answer the open questions
- [ ] Pick a build approach for Feature 1
- [ ] Write the design, then the implementation plan
