# Friends Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Record a 20–30 minute call with friends from the menu bar, then get an English recap with fun verdicts in History.

**Architecture:** Friends mode is a second kind of tray session next to meetings. The meeting module becomes `session.rs`, and its action takes the session kind. A friends call is recorded, queued and transcribed exactly like a meeting. Only the prompt is different, and the call is not compared with earlier calls.

**Tech Stack:** Rust (Tauri 2, rusqlite), React + TypeScript, i18next.

**Spec:** `Todo.md` (Feature 2 and the 2026-12-09 decisions). The meeting-coach plan, `docs/superpowers/plans/2026-12-09-meeting-coach.md`, describes the pipeline this reuses.

## Global Constraints

- Microphone only. The call is on speaker, and there are no speaker labels.
- Started and stopped from the menu bar. While it records, Stop replaces Cancel. There is no overlay, no mute and no Escape.
- The recap is in English, shown in History above the transcript, and comes from the Post Process provider. Apple Intelligence is refused.
- Saved with a non-empty source name, so the retention of older builds spares it.
- Every UI string goes through i18next, in all 29 locales.

## Review Focus

1. Starting a friends call while a meeting records (and the reverse) must not start a second recording. The tray only offers Start while idle, and the coordinator ignores other bindings while one records.
2. A cancel through the CLI or a shortcut must clear the recording kind, or the tray keeps showing Stop.
3. Turkish text with no speaker labels: the prompt must not invent who said what.
4. Re-running a friends call must not pull meeting reports into its prompt.
5. The History chip and the recap title must follow the session kind. An unknown kind must not crash the page.

---

### Task 1: The session kind, and the action generalized

**Files:** `src-tauri/src/managers/history.rs`, `src-tauri/src/meeting.rs` → `src-tauri/src/session.rs`, `lib.rs`, `actions.rs`, `utils.rs`, `tray.rs`, `managers/transcription_jobs.rs`, `src/bindings.ts`

**Interfaces:**

- Produces:
  - `SessionKind::FriendsCall`, stored as `"friends_call"`.
  - `session::recording() -> Option<SessionKind>` and `session::clear_recording()`.
  - `session::SessionAction(pub SessionKind)`.
  - `session::analyze(app, kind, entry_id, transcript)`.
  - The binding id `"friends_call"`, and the tray menu ids `start_friends_call` / `stop_friends_call`.

- [ ] **Step 1: Write the failing tests**
  - `session_kind_round_trips`: every kind parses back from `as_str`.
  - `friends_prompt_has_transcript_and_fun_sections`: the prompt contains the transcript inside `<transcript>` tags, `## Who won the argument`, `## Characters`, and asks for English.
  - `friends_call_menu_differs_from_meeting_menu`: the tray `MenuInputs` differ when the kind differs.
- [ ] **Step 2:** Run `cargo test --lib session_kind friends_prompt friends_call_menu`. Expected: compile failure (the code doesn't exist yet).
- [ ] **Step 3: Implement**
  - Rename the module with `git mv`.
  - Replace `RECORDING: AtomicBool` with a `Mutex<Option<SessionKind>>`.
  - The source name comes from the kind: `"Meeting"` or `"Friends call"`.
  - `analyze` runs `coach_prompt` with earlier meeting reports for a meeting, or `friends_prompt` for a friends call.
  - `run_job` keeps filler words only for meetings.
  - The idle tray menu gets Start Friends Call Recording below Start Meeting Recording. The language submenu index changes 7 → 8.
- [ ] **Step 4:** Run `cargo test --lib`. Expected: all pass.
- [ ] **Step 5: Commit**

### Task 2: History and translations

**Files:** `src/components/settings/history/HistorySettings.tsx`, `src/i18n/locales/*/translation.json`

- [ ] **Step 1: Add the keys to all 29 locales**
  - `tray.startFriendsCall` / `tray.stopFriendsCall`: "Start Friends Call Recording" / "Stop Friends Call Recording".
  - `settings.history.friendsCall` / `settings.history.callRecap`: "Friends call" / "Call recap".
- [ ] **Step 2: Map each session kind to its icon, chip label and report title**
  - Use one `Record<SessionKind, …>` so TypeScript fails when a kind is missing.
  - Meeting: `Users` icon. Friends call: `PhoneCall` icon.
- [ ] **Step 3:** Run `bun run lint && bun run build && bun run check:translations`. Expected: all pass.
- [ ] **Step 4:** Screenshot History with a friends-call entry (throwaway harness) in light and dark mode.
- [ ] **Step 5: Commit**
