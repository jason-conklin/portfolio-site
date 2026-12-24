import { useState } from "react";

import { Announcement, Slider } from "@/demos/controls";

// Constants from GiftPerch's suggestion endpoint.
const MIN_REQUEST = 3;
const MAX_REQUEST = 12;
const BUFFER = 2;
const EXTRA_PASSES = 3;

interface Pass {
  /** true = a new idea, false = one this person has already been shown. */
  ideas: boolean[];
}

/** Same loop as the server, with repeats spread evenly instead of coming from a model. */
function simulate(wanted: number, repeatRate: number) {
  const passes: Pass[] = [];
  let found = 0;
  let seen = 0;

  while (passes.length <= EXTRA_PASSES && found < wanted) {
    const request = Math.min(MAX_REQUEST, Math.max(MIN_REQUEST, wanted - found + BUFFER));
    const ideas = Array.from({ length: request }, () => {
      seen += 1;
      return Math.floor(seen * repeatRate) === Math.floor((seen - 1) * repeatRate);
    });
    found += ideas.filter(Boolean).length;
    passes.push({ ideas });
  }
  return { passes, shown: Math.min(found, wanted) };
}

export default function TopUpLoop() {
  const [wanted, setWanted] = useState(6);
  const [repeats, setRepeats] = useState(50);
  const { passes, shown } = simulate(wanted, repeats / 100);
  const result =
    shown === wanted
      ? `${wanted} new ideas after ${passes.length} ${passes.length === 1 ? "request" : "requests"}`
      : `${shown} of ${wanted} after ${passes.length} requests, then it stops`;

  return (
    <div className="demo">
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        <Slider
          label="Ideas requested"
          text={String(wanted)}
          large
          value={wanted}
          min={MIN_REQUEST}
          max={MAX_REQUEST}
          onChange={setWanted}
        />
        <Slider
          label="Ideas that are repeats"
          text={`${repeats}%`}
          large
          value={repeats}
          max={90}
          step={10}
          onChange={setRepeats}
        />
      </div>

      <p className="mt-8 text-h3 font-medium">{result}</p>
      <Announcement>{result}</Announcement>

      <ol className="mt-6 grid min-h-[19rem] content-start gap-4 md:min-h-[10rem]">
        {passes.map(({ ideas }, index) => {
          const kept = ideas.filter(Boolean).length;
          return (
            <li
              key={index}
              className="grid gap-x-6 gap-y-2 md:grid-cols-[17rem_1fr] md:items-center"
            >
              <span>
                <span className="font-medium">
                  {index === 0 ? "First request" : `Top-up ${index}`}
                </span>
                <span className="text-soft">{`: ${ideas.length} back, ${kept} new`}</span>
              </span>
              <span className="flex flex-wrap gap-1.5" aria-hidden="true">
                {ideas.map((isNew, i) => (
                  <span key={i} className={isNew ? "idea" : "idea idea--repeat"} />
                ))}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="mt-6 max-w-prose text-soft">
        Filled squares are new, crossed ones are repeats. This runs the loop from
        GiftPerch&rsquo;s public code, with made-up repeats in place of a model&rsquo;s
        answers.
      </p>
    </div>
  );
}
