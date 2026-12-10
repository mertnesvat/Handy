# Practice Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Practice page in the Handy window: pick a speaking framework, get a random everyday topic, talk for one minute, and get feedback on structure and clarity.

**Architecture:** A practice is a third tray-style session (`SessionKind::Practice`) started from the page instead of the menu bar. It reuses the quiet session recording, the background job queue, `session::analyze` and History. Its framework and topic are saved with the entry (new nullable `practice` column, JSON), so a re-run from History still knows them. The page follows a `PracticeState` event and the existing History and job events through a zustand store, so leaving the page mid-practice loses nothing.

**Tech Stack:** Rust (Tauri 2, tauri-specta, rusqlite), React + TypeScript, zustand, Tailwind v4, i18next.

**Spec:** the conversation of 2026-12-09/10, as played back and approved by Mert:

- For everyday talk (work, friends, family) and for learning the frameworks; app only, not the menu bar.
- The framework is picked before speaking and its steps stay on screen; a small "How it works" explains each step.
- Six frameworks: PREP, STAR, What? So what? Now what?, BLUF, SCQA, Past–Present–Future.
- Stops by itself at 1:00; can be stopped early.
- Feedback covers structure and clarity, not grammar, and rewrites the answer in the framework. English or Turkish answers; feedback in English.

## Global Constraints

- All UI strings through i18n, in all 29 locales (`bun run check:translations`).
- Rust sends codes or raw details, never translated text; the page owns its wording.
- Practice entries must stay out of retention and "last transcript": they always get `source_name` "Practice" and `session` "practice".
- New column is added through `ADDED_COLUMNS` (nullable TEXT), never a migration.
- No overlay, no mute, no Escape-to-cancel during a practice (same as other sessions).
- `cargo fmt`, `cargo clippy`, `bun run lint`, `bun run build` clean; conventional commits.

## Review Focus

1. A toggle that reaches the coordinator after a practice ended (the 60 s timer racing a Stop) must not start a new recording: a practice start without a pending setup is refused.
2. An earlier practice's timer must not stop a newer practice: the timer checks the run it was started for.
3. Cancel from the tray during a practice returns the page to ready and clears the pending setup.
4. Older Handy builds sharing history.db ignore the new `practice` column; a broken `practice` value reads as `None`, not an error.
5. Leaving the Practice page mid-recording or mid-feedback and coming back shows the live state, and the feedback still arrives.

---

### Task 1: Backend

**Files:**

- Create: `src-tauri/src/practice.rs`
- Modify: `src-tauri/src/managers/history.rs`, `src-tauri/src/session.rs`, `src-tauri/src/managers/transcription_jobs.rs`, `src-tauri/src/actions.rs`, `src-tauri/src/tray.rs`, `src-tauri/src/utils.rs`, `src-tauri/src/lib.rs`

**Interfaces (produces):**

- `SessionKind::Practice` (`"practice"`).
- `PracticeFramework { Prep, Star, WhatSoWhatNowWhat, Bluf, Scqa, PastPresentFuture }` (snake_case serde) and `PracticeSetup { framework, topic: String }`.
- `HistoryEntry.practice: Option<PracticeSetup>`.
- Commands: `practice_topic(framework) -> Result<String, String>`, `start_practice(setup) -> Result<(), String>` (Err when Handy is already recording), `stop_practice()`.
- Event `PracticeState`: `recording { seconds }`, `saved { entry_id }`, `ended`.

- [ ] **Step 1: Failing tests**: `session_kind_round_trips` covers Practice; `reads_the_practice_setup` and `a_broken_practice_value_reads_as_none` (history); `feedback_prompt_has_topic_steps_and_sections`, `topic_prompt_fits_the_framework`, `clean_topic_keeps_only_the_topic`, `every_framework_has_steps`, `practice_setup_round_trips_as_json` (practice); `every_session_kind_has_its_own_source_name` covers Practice.
- [ ] **Step 2: Run `cargo test --lib`**: Expected: compile errors / failures for the missing items.
- [ ] **Step 3: Implement.** Share the provider lookup and the timed LLM call between `analyze` and `practice_topic`. The topic prompt picks a random everyday theme so topics vary. `SessionAction` (Practice): start needs the pending setup, bumps the run id, emits `recording`, spawns the 60 s timer; stop takes the setup before clearing, queues with it, emits `saved` or `ended`. Cancel emits `ended`. The tray keeps Cancel during a practice. Filler words are kept for practices too.
- [ ] **Step 4: Run `cargo test --lib`**: Expected: all pass.
- [ ] **Step 5: Commit** `feat: practice a one-minute talk with a speaking framework`

### Task 2: Practice page, History label, translations

**Files:**

- Create: `src/components/settings/practice/PracticeSettings.tsx`, `src/stores/practiceStore.ts`
- Modify: `src/components/Sidebar.tsx`, `src/components/settings/index.ts`, `src/components/settings/history/HistorySettings.tsx`, `src/bindings.ts` (regenerated), `src/i18n/locales/*/translation.json`

- [ ] **Step 1:** Regenerate bindings (debug build, `--list-models`).
- [ ] **Step 2:** Store: framework, topic (fetched on first visit, on framework change and on New Topic), phase `ready | starting | recording(endsAt) | assessing(entryId?)`, feedback, error. Listeners are registered once and outlive the page.
- [ ] **Step 3:** Page: framework dropdown, steps line, when-to-use line, "How it works" fold; topic card with New Topic; Start Talking / Stop with a countdown and progress bar; feedback rendered as Markdown.
- [ ] **Step 4:** History: "Practice" chip, "Practice feedback" panel with the framework and topic above it.
- [ ] **Step 5:** en strings plus 28 translated locales; `bun run check:translations`, `bun run lint`, `bun run build`.
- [ ] **Step 6: Commit** `feat: add the Practice page`
