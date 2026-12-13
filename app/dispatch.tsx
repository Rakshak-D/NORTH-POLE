import { useEffect, useRef } from "react";
import {
  cents,
  money,
  split,
  type Tag,
  type Letter,
} from "../lib/letter";
import type { Turn } from "./reading";

export const roles = {
  Bramble: "Practical",
  Merry: "Sentimental",
  Pip: "Chaotic inventor",
};
export const marks = {
  hold: "Stands by it",
  bend: "Adjusted",
  concede: "Gave way",
};
export const price = (t: Tag) =>
  cents(t.price) > 0
    ? "Est. " + money(cents(t.price), t.currency)
    : "No estimate";
export const cited = (t: Turn) =>
  t.tag.stamp === "Unknown clause" && !t.note
    ? "Unverified passage"
    : t.evidence.replace(/^L\d+ /, "");
/** The visitor's letter, hung up. The cited sentence is marked in place. */
export function Sheet({
  input,
  evidence,
}: {
  input: Letter;
  evidence?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const parts = split(input.text).map((s) => s.trim());
  const hot = Number(evidence?.match(/^L(\d+) /)?.[1] ?? 0) - 1;
  useEffect(() => {
    const box = ref.current,
      mark = box?.querySelector<HTMLElement>("mark");
    if (!box || !mark || hot < 0) return;
    // Move the sheet's own scroll only, never the page.
    box.scrollTop = Math.max(0, mark.offsetTop - box.clientHeight / 3);
  }, [hot]);
  return (
    <section
      className="sheet"
      ref={ref}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable letter needs keyboard access
      tabIndex={0}
      aria-label="Your letter and budget"
    >
      <b>Dear Santa,</b>{" "}
      {parts.map((s, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: immutable numbered clauses may repeat
        <span key={i}>{i === hot ? <mark>{s}</mark> : s} </span>
      ))}
      <small>
        Budget {money(cents(input.budget), input.currency)} {input.currency}
      </small>
    </section>
  );
}

export function Archive({
  turns,
  pause,
  input,
}: {
  turns: Turn[];
  pause: () => void;
  input: Letter;
}) {
  return (
    <details
      className="archive"
      onToggle={(e) => {
        if (e.currentTarget.open) pause();
      }}
    >
      <summary>Read full council · {turns.length} available</summary>
      <p className="original">{input.text}</p>
      {turns.map((t) =>
        t.reply ? null : (
          <section
            key={t.tag.id + (t.note ? "challenge" : "proposal")}
            className={"c-" + t.speaker}
          >
            <small>
              {t.note
                ? "Challenge to " + t.tag.id
                : t.speaker + " · " + roles[t.speaker]}
            </small>
            <h3>
              {t.tag.gift} · {price(t.tag)} {t.tag.stamp}
            </h3>
            <blockquote>{cited(t)}</blockquote>
            <p>
              <b>{t.speaker}</b> {t.line}
            </p>
            {t.note && (
              <p>
                <b>
                  {t.note.target} · {marks[t.note.outcome]}
                </b>{" "}
                {t.note.answer}
              </p>
            )}
          </section>
        ),
      )}
    </details>
  );
}

