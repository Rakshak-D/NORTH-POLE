"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  examples,
  currencies,
  cents,
  money,
  letter,
  split,
  elves,
  type Elf,
  type Letter,
  type Tag,
  type Note,
  type Verdict,
  type EventData,
} from "../lib/letter";
import { Figure, Plane, Postmark, Seal, Snow, type Pose } from "./props";
import { listen, sounds } from "./sound";

const names = ["Jun", "Noor", "Bea"];
const roles = { Bramble: "Practical", Merry: "Sentimental", Pip: "Chaotic" };
const marks = { hold: "Stands by it", bend: "Adjusted", concede: "Gave way" };
const blank: Letter = { text: "", budget: "", currency: "USD" };
type Beat = {
  speaker: Elf;
  facing?: Elf;
  line: string;
  clause: string;
  note?: Note;
  reply?: boolean;
};
const count = (s: string) => s.split(/\s+/).length;
const clauseOf = (evidence: string) => evidence.split(" ")[0];
const price = (tag: Tag) =>
  cents(tag.price) > 0 ? "Est. " + money(cents(tag.price), tag.currency) : "";

// Change scenes by carrying the painted elves from one place to the next.
// Resolves once the new scene is in the page.
async function scene(change: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return change();
  const move = document.startViewTransition(() => flushSync(change));
  // A second scene may cut the first one short. The change still lands.
  move.ready.catch(() => {});
  move.finished.catch(() => {});
  await move.updateCallbackDone;
}
function Line({ name, text, who }: { name: string; text: string; who: Elf }) {
  return (
    <p className={"line " + who}>
      <b>{name}</b>{" "}
      {text.split(/\s+/).map((word, i) => (
        <span key={i} style={{ animationDelay: i * 55 + "ms" }}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

export default function Workshop() {
  const [input, set] = useState(blank),
    [sent, send] = useState(false),
    [tags, attach] = useState<Tag[]>([]),
    [notes, write] = useState<Note[]>([]),
    [verdict, decide] = useState<Verdict>(),
    [at, go] = useState(0),
    [auto, play] = useState(true),
    [choice, choose] = useState<Elf>(),
    [seal, crack] = useState<"whole" | "cracked" | "open">("whole"),
    [busy, wait] = useState(false),
    [queue, hold] = useState(0),
    [recorded, replay] = useState(""),
    [sound, hear] = useState(false),
    [error, warn] = useState("");
  const job = useRef<AbortController | null>(null);
  const paper = useRef<HTMLElement>(null);

  const beats: Beat[] = [
    ...tags.map((t) => ({
      speaker: t.id,
      line: t.why,
      clause: t.clause,
    })),
    // The argument waits for every gift to be on the table.
    ...(tags.length === 3 ? notes : []).flatMap((note) => [
      {
        speaker: note.speaker,
        facing: note.target,
        line: note.question,
        clause: clauseOf(note.evidence),
        note,
      },
      {
        speaker: note.target,
        facing: note.speaker,
        line: note.answer,
        clause: clauseOf(note.evidence),
        note,
        reply: true,
      },
    ]),
  ];
  const beat = beats[at];
  const choosing = sent && at === 9;
  const open = seal === "open" && !!verdict;
  const winner = open ? tags.find((t) => t.id === verdict.pick) : undefined;
  const shown = tags.slice(0, at + 1);
  const sentences = (input.text.match(/[.!?](?:\s|$)/g) ?? []).length;

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) play(false);
  }, []);
  // Leave time to read each line, then let the next elf speak.
  const line = beat?.line;
  const following = at < 8 ? !!beats[at + 1] : at === 8;
  useEffect(() => {
    if (!sent || !auto || !line || !following) return;
    const timer = setTimeout(() => go(at + 1), 1300 + count(line) * 215);
    return () => clearTimeout(timer);
  }, [sent, auto, at, line, following]);
  const voice = beat?.speaker;
  const stamped = at < 3 && !!tags[at]?.stamp;
  useEffect(() => {
    if (!sent || !voice) return;
    sounds[voice]();
    sounds.pencil();
    if (stamped) setTimeout(sounds.stamp, 700);
  }, [sent, at, voice, stamped]);
  // Long letters scroll on their own sheet to the words being argued over.
  useEffect(() => {
    const lit = document.querySelector<HTMLElement>(".lit");
    if (lit?.parentElement)
      lit.parentElement.scrollTop = lit.offsetTop - lit.offsetHeight;
  }, [at, sent, tags.length]);
  useEffect(() => {
    if (sent) paper.current?.focus({ preventScroll: true });
  }, [sent, choosing, open]);
  useEffect(() => {
    scrollTo({ top: 0 });
  }, [sent, open]);

  function stop() {
    job.current?.abort();
    job.current = null;
  }
  function clear() {
    wait(false);
    hold(0);
    warn("");
    go(0);
    attach([]);
    write([]);
    decide(undefined);
    choose(undefined);
    crack("whole");
    replay("");
  }
  function edit(next?: Letter) {
    stop();
    void scene(() => {
      clear();
      send(false);
      if (next) set(next);
    });
    setTimeout(() => {
      const field = document.querySelector("textarea");
      field?.focus();
      if (field) field.selectionStart = field.selectionEnd = field.value.length;
    }, 60);
  }
  function receive(event: EventData) {
    if (event.wait) return hold(event.wait);
    hold(0);
    if (event.tag) attach((old) => [...old, event.tag!]);
    if (event.notes) write(event.notes);
    if (event.verdict) decide(event.verdict);
  }
  async function submit() {
    const parsed = letter.safeParse(input);
    if (!parsed.success) {
      warn(
        cents(input.budget) <= 0 || cents(input.budget) > 100_000_000
          ? "Santa needs a budget. Use a number from 0.01 to 1,000,000, without commas."
          : "Write a sentence or two about someone imaginary. Keep it family-friendly and leave out contact details.",
      );
      return;
    }
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    await scene(() => {
      clear();
      wait(true);
      send(true);
      set(parsed.data);
    });
    try {
      const res = await fetch("/api/workshop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(115000),
        ]),
      });
      if (controller.signal.aborted) return;
      if (!res.ok || !res.body) {
        warn(
          res.status === 429
            ? "The post room is full. Wait a minute, then resend your letter."
            : res.status === 503
              ? "The workshop is offline. Keep your letter and try again shortly."
              : "We couldn’t accept that letter. Check the details and try again.",
        );
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "",
        done = false;
      for (;;) {
        const chunk = await reader.read();
        if (controller.signal.aborted) return;
        if (chunk.done) break;
        pending += chunk.value;
        const rows = pending.split("\n");
        pending = rows.pop()!;
        for (const row of rows) {
          const event: EventData = JSON.parse(row);
          if (event.error) {
            warn(event.error);
            return;
          }
          receive(event);
          done ||= !!event.verdict;
        }
      }
      if (!done) throw Error();
    } catch {
      if (!controller.signal.aborted)
        warn(
          "The connection broke. Your letter is safe. Try sending it again.",
        );
    } finally {
      if (job.current === controller) {
        wait(false);
        hold(0);
        job.current = null;
      }
    }
  }
  // An earlier live run, always labelled, for when the provider cannot answer.
  async function watch() {
    try {
      const run = await (await fetch("/recorded.json")).json();
      stop();
      await scene(() => {
        clear();
        set(run.input);
        replay(run.recorded);
        send(true);
        for (const event of run.events) receive(event);
      });
    } catch {
      warn("The recording did not load. Please try again.");
    }
  }
  function breakSeal() {
    if (seal !== "whole") return;
    crack("cracked");
    sounds.crack();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(
      () => {
        sounds.verdict();
        void scene(() => crack("open"));
      },
      still ? 0 : 620,
    );
  }

  function pose(id: Elf): Pose {
    if (open) return winner?.id === id ? "won" : "idle";
    if (choosing) return "idle";
    if (beat?.speaker === id)
      return beat.reply && beat.note?.outcome === "concede"
        ? "sorry"
        : "speaking";
    if (beat?.facing === id) return "facing";
    return shown.some((t) => t.id === id) ? "idle" : "reading";
  }
  // Lean toward whoever is being answered.
  const lean = (id: Elf) => {
    const other =
      beat?.speaker === id
        ? beat.facing
        : beat?.facing === id
          ? beat.speaker
          : undefined;
    return other
      ? Math.sign(elves.indexOf(other) - elves.indexOf(id))
      : id === "Bramble"
        ? 0.4
        : id === "Pip"
          ? -0.4
          : 0;
  };
  const settled = (id: Elf) => {
    const index = notes.findIndex((n) => n.target === id);
    return index >= 0 && tags.length === 3 && at >= 4 + index * 2
      ? notes[index]
      : undefined;
  };
  const waiting = queue
    ? `The post room is busy. Your letter keeps its place, about ${queue} seconds`
    : tags.length < 3
      ? "The elves are reading"
      : !notes.length
        ? "The elves are eyeing each other’s tags"
        : "Santa is reading the argument";
  const stalled = busy && (choosing ? !verdict : !beat || !following);

  return (
    <main className={open ? "verdict" : sent ? "council" : "writing"}>
      <div className="desk" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {open && <Snow />}
      <header>
        <h1>North Pole</h1>
        {!sent && <p>Three elves. One letter. One verdict.</p>}
      </header>
      {!sent && (
        <div className="peek">
          {elves.map((id, i) => (
            <Figure
              key={id + (sentences && sentences % 3 === i ? sentences : "")}
              id={id}
              pose={sentences && sentences % 3 === i ? "facing" : "idle"}
            />
          ))}
        </div>
      )}
      {open && (
        <div className="peek">
          <Figure id="Santa" words={count(verdict.reason)} pose="speaking" />
        </div>
      )}
      <article
        ref={paper}
        tabIndex={-1}
        aria-label={open ? "Santa’s reply" : "Your letter to Santa"}
      >
        <Postmark />
        {open && winner ? (
          <div className="reply">
            {recorded && (
              <div className="limit">
                <b>{recorded}</b>
              </div>
            )}
            <h2>Dear friend,</h2>
            <h3>{winner.gift}</h3>
            <strong>{price(winner)}</strong>
            <p>{verdict.reason}</p>
            <p>{verdict.tradeoff}</p>
            <p className="moment">{verdict.moment}</p>
            <p className="weighed">
              {notes.find((n) => n.question === verdict.weighed)?.speaker} made
              me think hardest: “{verdict.weighed}”
            </p>
            <div className="signature">
              Yours, Santa <Seal />
            </div>
          </div>
        ) : !sent ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h2>Dear Santa,</h2>
            <textarea
              aria-label="Fictional recipient and interests"
              aria-describedby="privacy"
              maxLength={500}
              placeholder="Tell me about someone imaginary… What do they love? What do they already have?"
              value={input.text}
              onChange={(e) => set({ ...input, text: e.target.value })}
            />
            <div className="budget">
              <label htmlFor="amount">My budget</label>
              <select
                aria-label="Currency"
                value={input.currency}
                onChange={(e) =>
                  set({
                    ...input,
                    currency: e.target.value as Letter["currency"],
                  })
                }
              >
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                id="amount"
                inputMode="decimal"
                placeholder="Amount"
                maxLength={10}
                value={input.budget}
                onChange={(e) => set({ ...input, budget: e.target.value })}
              />
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary">
              Send to the workshop <Plane />
            </button>
            <div className="samples">
              Borrow a letter{" "}
              {examples.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    set(ex);
                    warn("");
                  }}
                >
                  {names[i]}’s
                </button>
              ))}
            </div>
            <p id="privacy">
              Imaginary people only. An AI provider reads your letter.
            </p>
          </form>
        ) : (
          <>
            <h2>Dear Santa,</h2>
            <div
              className="original"
              role="region"
              aria-label="Your original letter"
              tabIndex={0}
            >
              {split(input.text).map((s, i) => (
                <mark
                  key={i}
                  className={
                    beat?.clause === "L" + (i + 1) ? "lit " + beat.speaker : ""
                  }
                  style={{
                    backgroundImage:
                      shown
                        .filter((t) => t.clause === "L" + (i + 1))
                        .map((t) => `var(--pencil-${t.id})`)
                        .join(", ") || undefined,
                  }}
                >
                  {s}
                </mark>
              ))}
            </div>
            <p className="limit">
              {recorded ? <b>{recorded}</b> : <span />}
              <span>
                Budget {money(cents(input.budget), input.currency)}{" "}
                {input.currency}
              </span>
            </p>
            <div className="talk" aria-live="polite">
              {error ? (
                <div role="alert">
                  <p>{error}</p>
                  <div className="remedy">
                    <button onClick={() => void submit()}>Resend</button>
                    <button onClick={() => void watch()}>
                      Watch a recorded council
                    </button>
                  </div>
                </div>
              ) : choosing ? (
                <div className="bet">
                  <p>
                    {choice
                      ? `You’d give ${choice}’s gift. Let’s see.`
                      : "Before Santa answers, which would you give? Pick a tag."}
                  </p>
                  {verdict && (
                    <button className="seal" onClick={breakSeal}>
                      <Seal cracked={seal === "cracked"} />
                      Break Santa’s seal
                    </button>
                  )}
                </div>
              ) : (
                beat && (
                  <>
                    {beat.reply && (
                      <p className={"line said " + beat.note!.speaker}>
                        <b>{beat.note!.speaker}</b> {beat.note!.question}
                      </p>
                    )}
                    <Line
                      key={at}
                      name={beat.speaker}
                      who={beat.speaker}
                      text={beat.line}
                    />
                  </>
                )
              )}
              {stalled && !error && (
                <p className="loading" role="status">
                  {waiting}
                </p>
              )}
            </div>
          </>
        )}
      </article>
      {sent && (
        <div className="seats">
          {elves.map((id) => {
            const tag = shown.find((t) => t.id === id);
            const note = settled(id);
            const body = tag ? (
              <>
                <small>
                  {id} <i>{roles[id]}</i>
                </small>
                <b className="gift">{tag.gift}</b>
                <span>{price(tag)}</span>
                {tag.stamp ? (
                  <em className="stamp">{tag.stamp}</em>
                ) : note ? (
                  <em className={note.outcome}>{marks[note.outcome]}</em>
                ) : null}
                {winner?.id === id && <Seal />}
              </>
            ) : (
              <small>{id}</small>
            );
            const look =
              "tag " +
              id +
              (tag ? "" : " empty") +
              (winner?.id === id ? " winner" : "") +
              (open && winner?.id !== id ? " passed" : "") +
              (choice === id ? " chosen" : "");
            return (
              <div className="seat" key={id}>
                <Figure
                  id={id}
                  pose={pose(id)}
                  lean={lean(id)}
                  words={beat?.speaker === id ? count(beat.line) : 0}
                />
                {choosing && !open && tag && !tag.stamp ? (
                  <button
                    className={look}
                    aria-pressed={choice === id}
                    onClick={() => choose(id)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={look}>{body}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {open && choice && (
        <p className="agree" role="status">
          {choice === winner?.id
            ? `You and Santa agree. ${choice} is unbearable about it.`
            : `You’d have given ${choice}’s gift. ${choice} will remember that.`}
        </p>
      )}
      {sent && (
        <nav aria-label="Letter controls">
          {open ? (
            <>
              <button
                className="primary"
                onClick={() =>
                  edit({ ...input, text: input.text.trimEnd() + "\nPS: " })
                }
              >
                Add a PS
              </button>
              <button
                onClick={() => {
                  crack("whole");
                  go(0);
                }}
              >
                Hear it again
              </button>
              <button onClick={() => edit(blank)}>New letter</button>
            </>
          ) : (
            <>
              {at > 0 && !error && (
                <button onClick={() => go(at - 1)}>Back</button>
              )}
              {!choosing && beat && !error && (
                <>
                  <button onClick={() => play(!auto)}>
                    {auto ? "Pause" : "Play"}
                  </button>
                  {following && (
                    <button
                      className={auto ? "" : "primary"}
                      onClick={() => go(at + 1)}
                    >
                      Next
                    </button>
                  )}
                </>
              )}
              <button onClick={() => edit()}>
                {busy ? "Cancel and edit" : "Edit letter"}
              </button>
            </>
          )}
        </nav>
      )}
      <button
        className="sound"
        aria-pressed={sound}
        onClick={() => {
          listen(!sound);
          hear(!sound);
          if (!sound) sounds.Pip();
        }}
      >
        Sound {sound ? "on" : "off"}
      </button>
    </main>
  );
}
