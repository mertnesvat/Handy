import { create } from "zustand";
import {
  commands,
  events,
  type PracticeFramework,
  type TopicError,
} from "@/bindings";

export type PracticePhase =
  | { kind: "ready" }
  | { kind: "starting" }
  | { kind: "recording"; endsAt: number }
  // `entryId` is null until the recording is saved to History.
  | { kind: "assessing"; entryId: number | null };

// The Practice page's state. It lives outside the page, so leaving the page
// mid-practice loses nothing: the listeners keep following it.
interface PracticeStore {
  framework: PracticeFramework;
  topic: string | null;
  topicLoading: boolean;
  topicError: TopicError | null;
  phase: PracticePhase;
  feedback: string | null;
  // Why the last try gave nothing: Handy was already recording, or no
  // feedback came back.
  problem: "busy" | "noFeedback" | null;
  initialized: boolean;
  initialize: () => Promise<void>;
  setFramework: (framework: PracticeFramework) => void;
  newTopic: () => Promise<void>;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

// Only the latest topic request may set the topic.
let topicRequest = 0;

export const usePracticeStore = create<PracticeStore>()((set, get) => ({
  framework: "prep",
  topic: null,
  topicLoading: false,
  topicError: null,
  phase: { kind: "ready" },
  feedback: null,
  problem: null,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ initialized: true });
    void get().newTopic();

    await events.practiceState.listen(({ payload }) => {
      if (payload.state === "recording") {
        set({
          phase: {
            kind: "recording",
            endsAt: Date.now() + payload.seconds * 1000,
          },
          feedback: null,
          problem: null,
        });
      } else if (payload.state === "saved") {
        set({ phase: { kind: "assessing", entryId: payload.entry_id } });
      } else {
        // Ended: a practice already saved is still getting its feedback.
        const { phase } = get();
        if (phase.kind !== "assessing" || phase.entryId === null) {
          set({ phase: { kind: "ready" } });
        }
      }
    });

    await events.historyUpdatePayload.listen(({ payload }) => {
      const { phase } = get();
      if (
        payload.action === "updated" &&
        phase.kind === "assessing" &&
        payload.entry.id === phase.entryId
      ) {
        const feedback = payload.entry.post_processed_text?.trim() || null;
        set({
          phase: { kind: "ready" },
          feedback,
          problem: feedback ? null : "noFeedback",
        });
      }
    });

    // A job that ends without updating the entry (it failed or was
    // cancelled) gave no feedback.
    await events.transcriptionJob.listen(({ payload }) => {
      const { phase } = get();
      const ended =
        payload.status.state === "finished" ||
        payload.status.state === "failed";
      if (
        ended &&
        phase.kind === "assessing" &&
        payload.entry_id === phase.entryId
      ) {
        set({ phase: { kind: "ready" }, problem: "noFeedback" });
      }
    });
  },

  setFramework: (framework) => {
    set({ framework });
    void get().newTopic();
  },

  newTopic: async () => {
    const request = ++topicRequest;
    set({ topicLoading: true, topicError: null });
    let topic: string | null = null;
    let topicError: TopicError | null = null;
    try {
      const result = await commands.practiceTopic(get().framework);
      if (result.status === "ok") topic = result.data;
      else topicError = result.error;
    } catch (error) {
      topicError = { kind: "failed", detail: String(error) };
    }
    if (request !== topicRequest) return;
    set({ topic, topicError, topicLoading: false });
  },

  start: async () => {
    const { framework, topic } = get();
    if (!topic) return;
    set({ phase: { kind: "starting" }, feedback: null, problem: null });
    try {
      const result = await commands.startPractice({ framework, topic });
      if (result.status === "error") {
        set({ phase: { kind: "ready" }, problem: "busy" });
      }
    } catch (error) {
      console.error("Failed to start the practice:", error);
      set({ phase: { kind: "ready" } });
    }
  },

  stop: async () => {
    set({ phase: { kind: "assessing", entryId: null } });
    await commands.stopPractice();
  },
}));
