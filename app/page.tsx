"use client";
import { useState, useRef, useEffect } from "react";
import {
  examples,
  currencies,
  cents,
  money,
  letter,
  split,
  elves,
  type Letter,
  type Tag,
  type Note,
  type Verdict,
  type EventData,
} from "../lib/letter";

function Postmark() {
  return (
    <svg
      className="post"
      viewBox="0 0 160 100"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      {[40, 48, 56, 64].map((y) => (
        <path key={y} d={"M2 " + y + " q17 -8 33 0 t33 0 t32 0"} />
      ))}
      <circle cx="110" cy="50" r="46" />
      <circle cx="110" cy="50" r="42" />
      <circle cx="110" cy="50" r="28" />
      <path id="arc" d="M76 51a34 34 0 1 1 68 0" stroke="none" />
      <g
        stroke="none"
        fill="currentColor"
        textAnchor="middle"
        fontSize="10"
        letterSpacing="2"
        fontWeight="700"
      >
        <text>
          <textPath href="#arc" startOffset="50%">
            NORTH POLE
          </textPath>
        </text>
        <text x="110" y="89">
          2026
        </text>
        <path d="M110 31l-11 16h6l-11 12h7l-9 9h36l-9-9h7l-11-12h6Z" />
        <path d="M108 66h4v7h-4z" />
      </g>
    </svg>
  );
}
const names = ["Jun", "Noor", "Bea"];
const roles = { Bramble: "Practical", Merry: "Sentimental", Pip: "Chaotic" };
const blank: Letter = { text: "", budget: "", currency: "USD" };
export default function Workshop() {
  const [input, set] = useState(blank),
    [tags, attach] = useState<Tag[]>([]),
    [notes, write] = useState<Note[]>([]),
    [verdict, decide] = useState<Verdict>(),
    [step, turn] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [sent, send] = useState(false);
  useEffect(() => {
    const highlight = document.querySelector<HTMLElement>(".lit");
    if (highlight?.parentElement)
      highlight.parentElement.scrollTop = highlight.offsetTop - 32;
  }, [step, tags, notes, verdict]);
  const job = useRef<AbortController | null>(null);
  const sheet = useRef<HTMLElement>(null);
  const active = tags[step],
    note = notes[step - tags.length];
  const sealed = sent && step === 6 && !!verdict;
  const winner = tags.find((t) => t.id === verdict?.pick);
  const speaker = sealed ? "Santa" : note?.speaker || active?.id;
  const target = note ? tags.find((t) => t.id === note.target) : active;
  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    if (sent) {
      sheet.current?.focus({ preventScroll: true });
      sheet.current?.scrollIntoView({ block: "center" });
    }
  }, [sent, step]);
  function edit(add = false) {
    job.current?.abort();
    job.current = null;
    wait(false);
    send(false);
    warn("");
    turn(0);
    attach([]);
    write([]);
    decide(undefined);
    if (add) set({ ...input, text: input.text.trimEnd() + "\n" });
    requestAnimationFrame(() => {
      const field = document.querySelector("textarea");
      field?.focus();
      if (field) field.selectionStart = field.selectionEnd = field.value.length;
    });
  }
  async function submit() {
    const parsed = letter.safeParse(input);
    if (!parsed.success) {
      warn(
        cents(input.budget) <= 0
          ? "Enter a positive budget with up to two decimal places."
          : "Write at least 8 characters about a fictional recipient. Keep it family-friendly and leave out contact details.",
      );
      return;
    }
    const controller = new AbortController();
    job.current = controller;
    wait(true);
    warn("");
    send(true);
    set(parsed.data);
    try {
      const res = await fetch("/api/workshop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw Error();
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "",
        done = false;
      while (true) {
        const chunk = await reader.read();
        if (controller.signal.aborted) return;
        if (chunk.done) break;
        pending += chunk.value;
        const lines = pending.split("\n");
        pending = lines.pop()!;
        for (const line of lines) {
          const event: EventData = JSON.parse(line);
          if (event.error) {
            warn(event.error);
            return;
          }
          if (event.tag) attach((old) => [...old, event.tag!]);
          if (event.notes) write(event.notes);
          if (event.verdict) {
            decide(event.verdict);
            done = true;
          }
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
        job.current = null;
      }
    }
  }
  const cost = (tag: Tag) =>
    tag.stamp || "Est. " + money(cents(tag.price), input.currency);
  const next =
    step < tags.length - 1
      ? "Next gift"
      : step === 2 && notes.length
        ? "Hear the debate"
        : note && step < 5
          ? "Next elf"
          : "";
  return (
    <main>
      <header>
        <h1>North Pole</h1>
        <p>Three elves. One letter. One verdict.</p>
      </header>
      <section ref={sheet} tabIndex={-1} aria-label="Santa’s desk">
        <div
          className={sent && speaker ? "cast playing" : "cast"}
          aria-hidden="true"
        >
          {(sealed ? ["Santa"] : elves).map((id) => (
            <i className={id + (speaker === id ? " speaking" : "")} key={id} />
          ))}
        </div>
        <article className={sent ? "sent" : ""}>
          <Postmark />
          <h2>Dear Santa,</h2>
          {!sent ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <textarea
                aria-label="Fictional recipient and interests"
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
                  placeholder="25"
                  maxLength={10}
                  value={input.budget}
                  onChange={(e) => set({ ...input, budget: e.target.value })}
                />
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="primary">
                Send to the workshop{" "}
                <svg
                  viewBox="0 0 28 24"
                  width="25"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                >
                  <path d="M1 9L26 1L20 23L12 15L7 20L8 13Z M8 13L26 1L12 15" />
                </svg>
              </button>
              <div className="samples">
                Try a letter{" "}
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
            </form>
          ) : (
            <>
              <div className="original" tabIndex={0}>
                {split(input.text).map((s, i) => (
                  <mark
                    key={i}
                    className={
                      (sealed ? winner : target)?.clause === "L" + (i + 1)
                        ? "lit"
                        : ""
                    }
                  >
                    {s}
                  </mark>
                ))}
              </div>
              <div className="limit">
                Budget · {money(cents(input.budget), input.currency)}{" "}
                {input.currency}
              </div>
              <div aria-live="polite" className="scene">
                {speaker && (
                  <div key={speaker + step} className={"visitor " + speaker}>
                    <i className={speaker} />
                  </div>
                )}
                {sealed && winner ? (
                  <div className="reply">
                    <small>Santa’s verdict</small>
                    <h3>{winner.gift}</h3>
                    <strong>{cost(winner)}</strong>
                    <p>
                      {verdict.reason} {verdict.tradeoff}
                    </p>
                    <p className="weighed">
                      {
                        notes.find((n) => n.question === verdict.weighed)
                          ?.speaker
                      }{" "}
                      asked “{verdict.weighed}”
                    </p>
                    <div className="signature">
                      Yours, Santa <span className="wax">N</span>
                    </div>
                  </div>
                ) : active ? (
                  <div key={step} className="tag">
                    <small>
                      {active.id} · {roles[active.id]} elf
                    </small>
                    <h3>{active.gift}</h3>
                    <strong className={active.stamp ? "stamp" : ""}>
                      {cost(active)}
                    </strong>
                    <p>{active.why}</p>
                  </div>
                ) : note && target ? (
                  <div key={step} className="talk">
                    <small>
                      {note.speaker} on {note.target}’s gift
                    </small>
                    <h3>{target.gift}</h3>
                    <p>“{note.question}”</p>
                    <p className="response">
                      <b>{note.target}</b> “{note.answer}”
                    </p>
                  </div>
                ) : null}
                {error ? (
                  <p role="alert">{error}</p>
                ) : (
                  busy &&
                  !next && (
                    <p className="loading" role="status">
                      {tags.length < 3
                        ? "The elves are reading"
                        : !notes.length
                          ? "The elves are comparing gifts"
                          : "Santa is weighing the choices"}
                      …
                    </p>
                  )
                )}
              </div>
              {next ? (
                <button className="primary" onClick={() => turn(step + 1)}>
                  {next} →
                </button>
              ) : step === 5 && verdict ? (
                <button className="seal" onClick={() => turn(6)}>
                  <span className="wax">N</span>Break Santa’s seal
                </button>
              ) : sealed ? (
                <button className="primary" onClick={() => edit(true)}>
                  Add a constraint
                </button>
              ) : null}
              <nav>
                {step > 0 && (
                  <button onClick={() => turn(step - 1)}>Back</button>
                )}
                <button onClick={() => edit()}>
                  {busy ? "Cancel & edit" : "Edit letter"}
                </button>
                {sealed && (
                  <button
                    onClick={() => {
                      edit();
                      set(blank);
                    }}
                  >
                    New letter
                  </button>
                )}
              </nav>
            </>
          )}
        </article>
      </section>
    </main>
  );
}
