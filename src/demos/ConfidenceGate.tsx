import { useState } from "react";

import { Announcement, Choices, Slider } from "@/demos/controls";

// The thresholds in the Applictus status engine. Everything below happens on the server in the real app.
const APPLY = 90;
const SUGGEST = 70;
const MIN = 50;

const signals = [
  {
    id: "interview",
    label: "Interview request",
    status: "Interview requested",
    applied: "Applictus makes the change and keeps the reasoning on the application.",
  },
  {
    id: "rejection",
    label: "Rejection",
    status: "Rejected",
    applied:
      "Applictus makes the change and locks it. Later mail can’t move it, but the user can.",
  },
  {
    id: "offer",
    label: "Offer",
    status: "Offer received",
    applied:
      "Applictus makes the change. Only an equally confident rejection, or the user, can move it now.",
  },
] as const;

export default function ConfidenceGate() {
  const [signalId, setSignalId] = useState<(typeof signals)[number]["id"]>("interview");
  const [confidence, setConfidence] = useState(82);
  const signal = signals.find((s) => s.id === signalId) ?? signals[0];

  const outcome =
    confidence >= APPLY ? "apply" : confidence >= SUGGEST ? "suggest" : "ignore";
  const result = {
    apply: {
      title: `Status becomes “${signal.status}”`,
      detail: signal.applied,
    },
    suggest: {
      title: `Suggests “${signal.status}”`,
      detail: "The status stays “Applied” until the user confirms it.",
    },
    ignore: {
      title: "Status stays “Applied”",
      detail: "The signal is too weak to change anything, or to bother anyone with.",
    },
  }[outcome];

  const zones = [
    { key: "ignore", label: "Leave it", from: MIN, to: SUGGEST },
    { key: "suggest", label: "Suggest", from: SUGGEST, to: APPLY },
    { key: "apply", label: "Apply", from: APPLY, to: 100 },
  ] as const;

  return (
    <div className="demo">
      <Choices
        legend="An email arrives that looks like"
        options={signals.map((option) => [option.id, option.label] as const)}
        value={signalId}
        onChange={setSignalId}
      />

      <div className="mt-8">
        <Slider
          label="How sure is the classifier?"
          text={(confidence / 100).toFixed(2)}
          large
          value={confidence}
          min={MIN}
          max={100}
          onChange={setConfidence}
        />
        <div className="gate" aria-hidden="true">
          {zones.map(({ key, label, from, to }) => (
            <div
              key={key}
              className="gate-zone"
              data-active={key === outcome || undefined}
              style={{ flexGrow: to - from }}
            >
              <span className="block font-medium">{label}</span>
              <span>
                {key === "ignore" ? "below 0.70" : `from ${(from / 100).toFixed(2)}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 min-h-[7rem]">
        <p className="text-h3 font-medium">{result.title}</p>
        <p className="mt-2 max-w-prose text-soft">{result.detail}</p>
        <Announcement>{`${result.title}. ${result.detail}`}</Announcement>
      </div>
    </div>
  );
}
