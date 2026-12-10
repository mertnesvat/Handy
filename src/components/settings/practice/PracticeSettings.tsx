import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  ChevronRight,
  Mic,
  RefreshCw,
  Square,
} from "lucide-react";
import type { PracticeFramework } from "@/bindings";
import { FRAMEWORK_KEYS } from "@/lib/practice";
import { usePracticeStore } from "@/stores/practiceStore";
import { useTranscriptionJobsStore } from "@/stores/transcriptionJobsStore";
import { Button } from "../../ui/Button";
import { Dropdown } from "../../ui/Dropdown";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { Spinner } from "../../ui/Spinner";
import { MarkdownContent } from "../../whats-new/MarkdownContent";

// Matches PRACTICE_SECONDS in practice.rs.
const PRACTICE_SECONDS = 60;

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Seconds left until `endsAt`, ticking while there is one.
const useSecondsLeft = (endsAt: number | null) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  if (endsAt === null) return PRACTICE_SECONDS;
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
};

export const PracticeSettings: React.FC = () => {
  const { t } = useTranslation();
  const {
    framework,
    topic,
    topicLoading,
    topicError,
    phase,
    feedback,
    problem,
    initialize,
    setFramework,
    newTopic,
    start,
    stop,
  } = usePracticeStore();
  const job = useTranscriptionJobsStore((state) =>
    phase.kind === "assessing" && phase.entryId !== null
      ? state.jobs[phase.entryId]
      : undefined,
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const secondsLeft = useSecondsLeft(
    phase.kind === "recording" ? phase.endsAt : null,
  );

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const keys = FRAMEWORK_KEYS[framework];
  const busy = phase.kind !== "ready";
  const frameworkOptions = (
    Object.keys(FRAMEWORK_KEYS) as PracticeFramework[]
  ).map((id) => ({ value: id, label: t(`${FRAMEWORK_KEYS[id]}.name`) }));

  let status: React.ReactNode = t("practice.hint");
  if (phase.kind === "starting") {
    status = t("practice.starting");
  } else if (phase.kind === "assessing") {
    // The transcript is done at 100%; the rest is the AI's feedback.
    const transcribed = job?.state === "running" && job.percent >= 100;
    status = (
      <span className="flex items-center gap-2">
        <Spinner />
        {transcribed ? t("practice.assessing") : t("practice.listening")}
      </span>
    );
  } else if (problem === "busy") {
    status = <span className="text-warning">{t("practice.busy")}</span>;
  }

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SettingsGroup title={t("practice.title")}>
        <div className="px-4 py-3 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">
              {t("practice.framework")}
            </span>
            <Dropdown
              options={frameworkOptions}
              selectedValue={framework}
              onSelect={(value) => setFramework(value as PracticeFramework)}
              disabled={busy}
            />
          </div>
          <p className="text-base font-semibold">{t(`${keys}.steps`)}</p>
          <p className="text-sm text-ink-2">{t(`${keys}.when`)}</p>
          <details
            open={guideOpen}
            onToggle={(e) => setGuideOpen(e.currentTarget.open)}
          >
            <summary className="flex w-fit items-center gap-1 cursor-pointer text-xs font-medium text-ink-3 hover:text-text [&::-webkit-details-marker]:hidden">
              {guideOpen ? (
                <ChevronDown width={14} height={14} className="shrink-0" />
              ) : (
                <ChevronRight
                  width={14}
                  height={14}
                  className="shrink-0 rtl:rotate-180"
                />
              )}
              {t("practice.howItWorks")}
            </summary>
            <p className="mt-2 rounded-control bg-wash px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line">
              {t(`${keys}.guide`)}
            </p>
          </details>
        </div>

        <div className="px-4 py-3 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-3">
              {t("practice.topic")}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void newTopic()}
              disabled={busy || topicLoading}
              className="flex items-center gap-1"
            >
              <RefreshCw width={12} height={12} />
              {t("practice.newTopic")}
            </Button>
          </div>
          {topicLoading ? (
            <p className="flex items-center gap-2 text-sm text-ink-3">
              <Spinner />
              {t("practice.findingTopic")}
            </p>
          ) : topicError?.kind === "no_provider" ? (
            <p className="text-sm text-warning">
              {t("practice.noProvider", {
                advanced: t("sidebar.advanced"),
                experimental: t("settings.advanced.experimentalToggle.label"),
                postProcessing: t("settings.debug.postProcessingToggle.label"),
                postProcess: t("sidebar.postProcessing"),
              })}
            </p>
          ) : topicError ? (
            <p className="text-sm text-error select-text">
              {t("practice.topicFailed", { error: topicError.detail })}
            </p>
          ) : (
            // The AI writes in English, whatever the app language.
            <p dir="auto" className="text-lg font-medium select-text">
              {topic}
            </p>
          )}
        </div>

        <div className="px-4 py-4 space-y-3">
          <div className="flex items-center gap-4">
            {phase.kind === "recording" ? (
              <Button
                variant="danger"
                onClick={() => void stop()}
                className="flex items-center gap-2"
              >
                <Square width={14} height={14} fill="currentColor" />
                {t("practice.stop")}
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => void start()}
                disabled={busy || topicLoading || !topic}
                className="flex items-center gap-2"
              >
                <Mic width={14} height={14} />
                {t("practice.start")}
              </Button>
            )}
            {phase.kind !== "assessing" && (
              <span className="text-2xl font-semibold tabular-nums">
                {formatTime(secondsLeft)}
              </span>
            )}
          </div>
          {phase.kind === "recording" && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-wash">
              <div
                className="h-full rounded-full bg-background-ui transition-[width] duration-200 ease-linear"
                style={{
                  width: `${((PRACTICE_SECONDS - secondsLeft) / PRACTICE_SECONDS) * 100}%`,
                }}
              />
            </div>
          )}
          <div className="text-sm text-ink-3">{status}</div>
        </div>
      </SettingsGroup>

      {(feedback || problem === "noFeedback") && (
        <SettingsGroup title={t("practice.feedback")}>
          <div dir="auto" className="px-4 py-3 select-text cursor-text">
            {feedback ? (
              <MarkdownContent markdown={feedback} />
            ) : (
              <p className="text-sm text-ink-2">{t("practice.noFeedback")}</p>
            )}
          </div>
        </SettingsGroup>
      )}
    </div>
  );
};
