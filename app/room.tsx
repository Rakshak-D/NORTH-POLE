"use client";
import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { elves, type Elf, type Note, type Tag, type Verdict } from "../lib/letter";
import { Figure, Seal, type Pose } from "./props";
import { marks, price, roles } from "./dispatch";
import type { RecordBook } from "./reading";

/** Which exchange is in the spotlight: note `i`, asking (0) or answering (1). */
export type Live = { i: number; phase: 0 | 1 } | null;
const strip = (e: string) => e.replace(/^L\d+ /, "");
const size = (s: string) =>
  s.length <= 75 ? 1 : s.length <= 140 ? 2 : s.length <= 230 ? 3 : 4;
const css = (v: Record<string, string | number>) => v as CSSProperties;

/* ───────── one elf's desk ───────── */
export function Desk(p: {
  id: Elf;
  tag?: Tag;
  note?: Note;
  index: number;
  pose: Pose;
  look: number;
  involved: boolean;
  stamp?: { text: string; good: boolean };
  gone: boolean;
  backed: boolean;
  winner: boolean;
  canBack: boolean;
  from: number;
  onBack: () => void;
  onElf: () => void;
  onSpot: (i: number, phase: 0 | 1) => void;
  liveAt?: 0 | 1;
}) {
  const { id, tag, note } = p;
  const proof = tag
    ? tag.stamp === "Unknown clause"
      ? "Unverified passage"
      : strip(tag.evidence)
    : "";
  return (
    <section
      className={"desk c-" + id}
      data-elf={id}
      data-involved={p.involved}
      data-winner={p.winner}
      aria-label={id + "’s desk"}
    >
      <button
        type="button"
        className="elf"
        onClick={p.onElf}
        style={css({ "--look": p.look + "deg" })}
        aria-label={
          id + ": show the sentence behind their gift in your letter"
        }
      >
        <Figure id={id} pose={p.pose} />
      </button>
      <div className="top">
        {tag ? (
          <article
            className="paper gift"
            data-gone={p.gone}
            data-backed={p.backed}
            data-winner={p.winner}
          >
            <small>
              {id} · {roles[id]}
            </small>
            <h2 data-size={size(tag.gift)}>{tag.gift}</h2>
            <p className="price">
              {price(tag)}
              {tag.stamp && <em> · {tag.stamp}</em>}
            </p>
            <p className="why">{tag.why}</p>
            <p className="quote">
              <span>In your letter</span> {proof}
            </p>
            {p.stamp && (
              <b className={"stamp" + (p.stamp.good ? " good" : "")}>
                {p.stamp.text}
              </b>
            )}
            {p.winner && <b className="ribbon">Santa’s pick</b>}
            {p.canBack && !tag.stamp && (
              <button
                type="button"
                className="flag"
                aria-pressed={p.backed}
                onClick={p.onBack}
              >
                {p.backed ? "Your pick" : "Back this gift"}
              </button>
            )}
            {!p.canBack && p.backed && <b className="flagged">Your pick</b>}
          </article>
        ) : (
          <article className="paper blank" aria-hidden="true">
            <i />
            <i />
            <i />
          </article>
        )}
        {note && tag && (
          <aside
            className="paper slip"
            data-slip={p.index}
            data-live={p.liveAt === 0}
            style={css({
              "--from": "var(--" + note.speaker + ")",
              "--on": "var(--on-" + note.speaker + ")",
              "--hif": "var(--hi-" + note.speaker + ")",
              "--dx": p.from * 46 + "px",
            })}
          >
            <i className="pin" aria-hidden="true" />
            <small>
              {note.speaker} objects to {id}’s gift
            </small>
            <p>{note.question}</p>
            <p className="quote">
              <span>Because of</span> {strip(note.evidence)}
            </p>
          </aside>
        )}
        {note && tag && (
          <aside
            className="paper answer"
            data-answer={p.index}
            data-live={p.liveAt === 1}
            data-outcome={note.outcome}
          >
            <small>
              {id} · {marks[note.outcome]}
            </small>
            <p>{note.answer}</p>
            <button
              type="button"
              className="spot"
              onClick={() => p.onSpot(p.index, 0)}
            >
              Replay this exchange
            </button>
          </aside>
        )}
      </div>
      <div className="front" aria-hidden="true">
        <span className="plate">{id}</span>
      </div>
    </section>
  );
}

/* ───────── string from the objector to the slip they pinned ───────── */
type Cord = { d: string; i: number; from: Elf; x: number; y: number };
export function Strings({
  notes,
  live,
  zone,
  hidden,
}: {
  notes: Note[];
  live: Live;
  zone: RefObject<HTMLElement | null>;
  hidden: boolean;
}) {
  const [cords, setCords] = useState<Cord[]>([]);
  useLayoutEffect(() => {
    const box = zone.current;
    if (!box) return;
    const measure = () => {
      if (!notes.length || matchMedia("(max-width: 899px)").matches) {
        setCords([]);
        return;
      }
      const o = box.getBoundingClientRect();
      const next: Cord[] = [];
      notes.forEach((n, i) => {
        const head = box
          .querySelector<HTMLElement>(`[data-elf="${n.speaker}"] .elf`)
          ?.getBoundingClientRect();
        const slip = box
          .querySelector<HTMLElement>(`[data-slip="${i}"]`)
          ?.getBoundingClientRect();
        if (!head || !slip) return;
        const sx = head.left + head.width / 2 - o.left,
          sy = head.top + head.height * 0.2 - o.top;
        const right = slip.left + slip.width / 2 > head.left + head.width / 2;
        const ax = (right ? slip.left : slip.right) - o.left,
          ay = slip.top + 34 - o.top;
        const gx = ax + (right ? -16 : 16) - (right ? 1 : -1) * ((i % 3) * 5);
        const top = Math.min(sy, ay) - 34 - i * 10;
        next.push({
          i,
          from: n.speaker,
          x: ax,
          y: ay,
          d: `M${sx} ${sy}C${sx} ${top - 16} ${gx} ${top - 16} ${gx} ${top + 36}L${gx} ${ay - 14}Q${gx} ${ay} ${ax} ${ay}`,
        });
      });
      setCords(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [notes, zone]);
  return (
    <svg className="cords" aria-hidden="true" data-hidden={hidden}>
      {cords.map((c) => (
        <g
          key={c.i}
          className={"cord c-" + c.from}
          data-live={live?.i === c.i}
        >
          <path d={c.d} pathLength={1} />
          <circle cx={c.x} cy={c.y} r="6" />
        </g>
      ))}
    </svg>
  );
}

/* ───────── Santa's porthole and the sealed reply ───────── */
export function Porthole({
  state,
}: {
  state: "away" | "ready" | "open";
}) {
  return (
    <div className="porthole" data-state={state}>
      <div className="glass">
        <Figure id="Santa" pose={state === "open" ? "speaking" : "idle"} />
      </div>
      <i className="shutter l" />
      <i className="shutter r" />
      <span className="plaque">Santa’s office</span>
    </div>
  );
}

export function Envelope({
  open,
  onOpen,
  innerRef,
}: {
  open: boolean;
  onOpen: () => void;
  innerRef: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <button
      type="button"
      ref={innerRef}
      className="envelope"
      data-open={open}
      onClick={onOpen}
      aria-label={open ? "Fold Santa’s reply away" : "Break Santa’s seal"}
    >
      <span className="cord-up" aria-hidden="true" />
      <span className="back" aria-hidden="true" />
      <span className="flap" aria-hidden="true" />
      <Seal cracked={open} />
      <span className="words">
        {open ? "Fold Santa’s reply away" : "Break Santa’s seal"}
      </span>
    </button>
  );
}

/* ───────── Santa's reply: a letter laid across the council ───────── */
export function Reply({
  v,
  tag,
  book,
  choice,
  innerRef,
  children,
}: {
  v: Verdict;
  tag: Tag;
  book: RecordBook;
  choice?: Elf;
  innerRef: RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const matches = book.notes.filter((n) => n.question === v.weighed);
  const swayed = matches.length === 1 ? matches[0].speaker : undefined;
  return (
    <section
      className={"reply c-" + tag.id}
      ref={innerRef}
      tabIndex={-1}
      aria-label="Santa’s reply"
    >
      <div className="pick">
        <small>Santa’s pick · {tag.id}</small>
        <h2 data-size={size(tag.gift)}>{tag.gift}</h2>
        <b className="est">{price(tag)}</b>
        <div className="santa" aria-hidden="true">
          <Figure id="Santa" pose="won" />
        </div>
        <div className="sign-off">
          <div className="signature">
            Yours, Santa <Seal />
          </div>
          {choice && (
            <p className="agree">
              {choice === tag.id
                ? "You and Santa agree."
                : "You picked " +
                  choice +
                  "’s gift. Santa chose " +
                  tag.id +
                  "’s."}
            </p>
          )}
        </div>
      </div>
      <div className="decree">
        <p className="decision" data-size={size(v.reason)}>
          {v.reason}
        </p>
        <p>{v.tradeoff}</p>
        <small>How to give it</small>
        <p>{v.moment}</p>
        <blockquote>
          <small>The argument that swayed me{swayed && " · " + swayed}</small>
          {v.weighed}
        </blockquote>
        {children}
      </div>
    </section>
  );
}

export const order = elves;
