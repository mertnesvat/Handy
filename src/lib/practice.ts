import type { PracticeFramework } from "@/bindings";

// Where each framework's text lives (name, steps, when, guide), in the
// order the Practice page lists them.
export const FRAMEWORK_KEYS: Record<PracticeFramework, string> = {
  prep: "practice.frameworks.prep",
  star: "practice.frameworks.star",
  what_so_what_now_what: "practice.frameworks.whatSoWhatNowWhat",
  bluf: "practice.frameworks.bluf",
  scqa: "practice.frameworks.scqa",
  past_present_future: "practice.frameworks.pastPresentFuture",
};
