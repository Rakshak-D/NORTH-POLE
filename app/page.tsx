"use client";
import {
  startTransition,
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  examples,
  currencies,
  cents,
  letter,
  elves,
  type Elf,
  type Letter,
} from "../lib/letter";
import { Figure, Plane, Postmark } from "./props";
import { GiftPost } from "./gift";
import { storyResult, type Parcel } from "../lib/adventure";
import { listen, sounds } from "./sound";
import { collector, empty, sequence, rows } from "./reading";
import { Archive, Sheet, marks } from "./dispatch";
import {
  Desk,
  Envelope,
  Porthole,
  Reply,
  Strings,
  type Live,
} from "./room";
const names = ["Jun", "Noor", "Bea"];
const blank: Letter = { text: "", budget: "", currency: "USD" };
const place: Record<Elf, number> = { Bramble: 0, Merry: 1, Pip: 2 };
const words = (s: string) => s.split(/\s+/).length;
const END = 6; // three exchanges, each asked (even step) then answered (odd step)

function useReduced() {
  const [reduced, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => set(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export default function Workshop() {
  const [input, set] = useState(blank),
    [sent, send] = useState(false),
    [book, update] = useState(empty),
    [makeGift, requestGift] = useState(false),
    [giftStatus, giftState] = useState<"pending" | "failed">(),
    [gift, saveGift] = useState<Parcel>(),
    [recorded, label] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [sound, hear] = useState(false),
    // Presentation state. It only follows the book; it never gates it.
    [step, goStep] = useState(-1),
    [reach, setReach] = useState(-1),
    [run, play] = useState(false),
    [focus, look] = useState<Elf>(),
    [talk, speak] = useState<Elf[]>([]),
    [choice, choose] = useState<Elf>(),
    [open, reveal] = useState(false),
    [typing, type] = useState(false);
  const draft = useRef<Letter | null>(null);
  const job = useRef<AbortController | null>(null),
    root = useRef<HTMLElement>(null),
    paper = useRef<HTMLElement>(null),
    zone = useRef<HTMLDivElement>(null),
    reply = useRef<HTMLElement>(null),
    seal = useRef<HTMLButtonElement>(null),
    edited = useRef(false),
    began = useRef(false),
    seen = useRef(0);
  const reduced = useReduced();
  const turns = sequence(book),
    v = book.verdict,
    winner = open && v ? book.tags.find((t) => t.id === v.pick) : undefined,
    notes = book.notes,
    fail = !!error;
  const live = useMemo<Live>(() =>
    step >= 0 && step < END && notes[step >> 1]
      ? { i: step >> 1, phase: (step & 1) as 0 | 1 }
      : null, [step, notes]);
  const liveNote = live ? notes[live.i] : undefined;
  const waiting = book.queue
    ? "Post room busy. Retrying in about " + book.queue + " seconds."
    : book.tags.length < elves.length
      ? "The elves are reading your letter."
      : !notes.length
        ? "The elves are comparing gifts."
        : "Santa is weighing the arguments.";
  const goto = useCallback((s: number) => {
    goStep(s);
    setReach((r) => Math.max(r, s));
  }, []);
  const spot = (i: number, phase: 0 | 1) => {
    play(false);
    look(undefined);
    goto(i * 2 + phase);
  };
  const replay = () => {
    look(undefined);
    setReach(-1);
    goStep(-1);
    if (reduced) {
      goto(END);
      return;
    }
    goto(0);
    play(true);
  };

  useEffect(() => {
    const pause = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      job.current?.abort();
      listen(false);
    };
  }, []);
  // A proposal that has just landed gets a moment of talking. Nothing waits on it.
  useEffect(() => {
    const n = book.tags.length;
    if (n > seen.current && !reduced) {
      const fresh = book.tags.slice(seen.current).map((t) => t.id);
      speak(fresh);
      const t = setTimeout(() => speak([]), 2600);
      seen.current = n;
      return () => clearTimeout(t);
    }
    seen.current = n;
    speak([]);
  }, [book.tags, reduced]);
  // When the objections arrive, the council either argues them out aloud or,
  // with reduced motion, simply settles. The text is already on the desks.
  useEffect(() => {
    if (!notes.length || began.current) return;
    began.current = true;
    if (reduced) goto(END);
    else {
      goto(0);
      play(true);
    }
  }, [notes.length, reduced, goto]);
  const delay = liveNote
    ? 900 + words(live?.phase ? liveNote.answer : liveNote.question) * 200
    : 0;
  useEffect(() => {
    if (!run || !live || fail) return;
    const t = setTimeout(() => {
      if (step + 1 >= END) play(false);
      goto(step + 1);
    }, delay);
    return () => clearTimeout(t);
  }, [run, step, delay, fail, live, goto]);
  useEffect(() => {
    // Each hat has its bell; an answer is stamped a beat after it.
    if (!live || !liveNote || fail || open) return;
    sounds[live.phase ? liveNote.target : liveNote.speaker]();
    if (!live.phase) return;
    const t = setTimeout(sounds.stamp, 240);
    return () => clearTimeout(t);
  }, [live, liveNote, fail, open]);
  // Keep a spotlit note in view while the argument runs on its own.
  useEffect(() => {
    if (!run || !live) return;
    const el = zone.current?.querySelector(
      live.phase ? `[data-answer="${live.i}"]` : `[data-slip="${live.i}"]`,
    );
    const r = el?.getBoundingClientRect();
    if (r && (r.bottom > innerHeight - 70 || r.top < 70))
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [live, run]);
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => type(false), 900);
    return () => clearTimeout(t);
  }, [typing]);

  const scene = open ? "verdict" : sent ? "council" : "writing";
  useEffect(() => {
    if (!sent) root.current?.removeAttribute("data-posting");
  }, [sent]);
  // Once the street has settled, paint the (inert, invisible) council once so the
  // first frame after Send does not pay for decoding and rastering it.
  useEffect(() => {
    const t = setTimeout(() => root.current?.setAttribute("data-warm", ""), 900);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (scene === "writing") {
      if (edited.current) {
        const field = document.querySelector("textarea");
        field?.focus();
        if (field)
          field.selectionStart = field.selectionEnd = field.value.length;
      }
      return;
    }
    if (scene === "council") {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      paper.current?.focus({ preventScroll: true });
    }
  }, [scene]);
  // Santa's reply unfolds out of its envelope, from wherever the envelope hangs.
  useEffect(() => {
    const el = reply.current,
      env = seal.current;
    if (!open || !el) return;
    el.focus({ preventScroll: true });
    const b = el.getBoundingClientRect();
    const top = b.top + scrollY - (matchMedia("(max-width: 899px)").matches ? 70 : 250);
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
    if (reduced || !env || !el.animate) return;
    const a = env.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2),
      dy = a.top + a.height / 2 - (b.top + b.height / 2),
      k = Math.max(0.12, a.width / b.width);
    const run = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(-4deg)` },
        { transform: "none" },
      ],
      { duration: 640, easing: "cubic-bezier(.2,.9,.25,1.04)" },
    );
    return () => run.cancel();
  }, [open, reduced]);
  // Pointer parallax in the street. A few pixels; off with reduced motion.
  useEffect(() => {
    if (reduced || sent) return;
    const root = document.documentElement;
    const move = (e: PointerEvent) =>
      root.style.setProperty("--px", String((e.clientX / innerWidth - 0.5) * 2));
    addEventListener("pointermove", move, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      root.style.removeProperty("--px");
    };
  }, [reduced, sent]);

  function reset() {
    saveGift(undefined);
    giftState(undefined);
    update(empty);
    label("");
    warn("");
    wait(false);
    goStep(-1);
    setReach(-1);
    play(false);
    look(undefined);
    speak([]);
    seen.current = 0;
    began.current = false;
    choose(undefined);
    reveal(false);
  }
  function edit(next?: Letter) {
    job.current?.abort();
    job.current = null;
    edited.current = true;
    requestGift(false);
    reset();
    if (next && next.text.length > 495 && next.text === input.text)
      warn(
        "Shorten the letter to make room for a PS. The limit is 500 characters.",
      );
    send(false);
    set(next ?? draft.current ?? input);
    draft.current = null;
  }
  async function submit(recording = false) {
    if (job.current) return;
    const parsed = letter.safeParse(input);
    if (!parsed.success) {
      warn(
        cents(input.budget) <= 0 || cents(input.budget) > 100000000
          ? "Enter a budget from 0.01 to 1,000,000 without commas."
          : "Write 8–500 characters about someone imaginary. Keep it family-friendly and leave out contact details.",
      );
      return;
    }
    let delivered = false;
    const c = new AbortController();
    job.current = c;
    // The press is acknowledged at once by CSS alone (the letter folds into the
    // slot); the heavy council render waits its turn and never blocks that frame.
    root.current?.setAttribute("data-posting", "");
    startTransition(() => {
      reset();
      send(true);
      wait(true);
      set(parsed.data);
    });
    sounds.stamp();
    const signal = AbortSignal.any([
      c.signal,
      AbortSignal.timeout(recording ? 12000 : 115000),
    ]);
    try {
      if (recording) {
        draft.current = input;
        label("Loading recorded council");
        const run = await (await fetch("/recorded.json", { signal })).json();
        if (c.signal.aborted) return;
        const original = letter.parse(run.input),
          collect = collector(original);
        if (
          typeof run.recorded !== "string" ||
          !run.recorded.startsWith("Recorded live")
        )
          throw Error();
        let result = empty;
        for (const event of run.events) result = collect(event);
        if (!result.verdict) throw Error();
        set(original);
        label(run.recorded);
        update(result);
        return;
      }
      const res = await fetch("/api/workshop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(makeGift ? { ...parsed.data, makeGift: true } : parsed.data),
        signal,
      });
      if (c.signal.aborted) return;
      if (!res.ok || !res.body) {
        warn(
          res.status === 429
            ? "The post room is full. Wait a minute, then resend your letter."
            : res.status === 503
              ? "The workshop is offline. Keep your letter and try again shortly."
              : "Check your letter and try again.",
        );
        return;
      }
      const collect = collector(parsed.data);
      for await (const event of rows(res.body)) {
        if (c.signal.aborted) return;
        if (delivered) {
          const { story } = storyResult.parse(event);
          if (story) saveGift({ story, note: "" });
          giftState(story ? undefined : "failed");
          return;
        }
        const result = collect(event);
        if (result.error) {
          warn(result.error);
          return;
        }
        update(result);
        if (result.verdict) {
          if (!makeGift) return;
          delivered = true;
          wait(false);
          giftState("pending");
        }
      }
      throw Error();
    } catch {
      if (delivered) {
        if (!c.signal.aborted) giftState("failed");
        return;
      }
      if (recording && !c.signal.aborted) label("");
      if (!c.signal.aborted)
        warn(
          recording
            ? "The recording did not load. Please try again."
            : "The connection broke. Your letter is safe. Try sending it again.",
        );
    } finally {
      if (job.current === c) {
        wait(false);
        job.current = null;
      }
    }
  }

  // ── who is doing what ──
  const landed = (i: number) => reach >= i * 2 + 1;
  const conceded = (id: Elf) => {
    const i = notes.findIndex((n) => n.target === id);
    return i >= 0 && landed(i) && notes[i].outcome === "concede";
  };
  const speakerNow: Elf | undefined = liveNote
    ? live?.phase
      ? liveNote.target
      : liveNote.speaker
    : undefined;
  const listenerNow: Elf | undefined = liveNote
    ? live?.phase
      ? liveNote.speaker
      : liveNote.target
    : undefined;
  const pose = (id: Elf) => {
    if (winner) return id === winner.id ? "won" : conceded(id) ? "sorry" : "idle";
    if (id === speakerNow) return conceded(id) && live?.phase ? "sorry" : "speaking";
    if (id === listenerNow) return "listening";
    if (talk.includes(id)) return "speaking";
    if (!book.tags.length) return "reading";
    return conceded(id) ? "sorry" : "idle";
  };
  const gaze = (id: Elf) => {
    const other = id === listenerNow ? speakerNow : undefined;
    if (other) return (place[other] > place[id] ? 1 : -1) * 18;
    return !book.tags.length ? (1 - place[id]) * 14 : 0;
  };
  const hot = liveNote
    ? liveNote.evidence
    : focus
      ? book.tags.find((t) => t.id === focus)?.evidence
      : !notes.length
        ? book.tags[book.tags.length - 1]?.evidence
        : undefined;
  const state = !v ? "away" : open ? "open" : "ready";
  const status = fail
    ? ""
    : open
      ? "Santa has decided. Every argument is still on the desks."
      : v
        ? "Santa’s reply is here. Back a gift if you like, then break the seal."
        : busy
          ? waiting
          : "";
  const heard = fail
    ? ""
    : open
      ? "Santa’s reply is open."
      : v
        ? "Santa’s reply has arrived. You can back a gift, then break the seal."
        : liveNote
          ? (live?.phase
              ? liveNote.target + " answers " + liveNote.speaker
              : liveNote.speaker +
                " objects to " +
                liveNote.target +
                "’s " +
                liveNote.gift)
          : notes.length
            ? "The elves have raised their objections."
            : book.tags.length
              ? book.tags.length + " of 3 proposals are on the desks."
              : "";
  const argue = !!notes.length && !open;
  const edits = (
    <nav aria-label="Letter controls">
      {open ? (
        <>
          <button
            type="button"
            className="primary"
            onClick={() =>
              edit({
                ...input,
                text:
                  input.text.trimEnd().length <= 495
                    ? input.text.trimEnd() + "\nPS: "
                    : input.text,
              })
            }
          >
            Add a PS
          </button>
          <button
            type="button"
            onClick={() => {
              reveal(false);
              choose(undefined);
              replay();
            }}
          >
            Replay council
          </button>
          <button type="button" onClick={() => edit(blank)}>
            New letter
          </button>
          {winner && !recorded && giftStatus && (
            <span className="gift-status" role="status" data-state={giftStatus}>
              {giftStatus === "pending"
                ? "Writing your three envelopes…"
                : "Story gift unavailable. Santa’s choice is yours to keep."}
            </span>
          )}
          {winner && gift && !recorded && (
            <GiftPost prop={winner.gift} parcel={gift} save={saveGift} />
          )}
          {recorded && (
            <button type="button" onClick={() => edit()}>
              Return to my letter
            </button>
          )}
        </>
      ) : (
        <>
          {argue && !fail && !reduced && (
            <button
              type="button"
              onClick={() => {
                if (run) play(false);
                else if (reach >= END - 1) replay();
                else {
                  play(true);
                  if (step < 0 || step >= END) goto(Math.max(0, reach));
                }
              }}
            >
              {run
                ? "Pause the argument"
                : reach >= END - 1
                  ? "Replay the argument"
                  : "Resume the argument"}
            </button>
          )}
          <button type="button" onClick={() => edit()}>
            {busy ? "Cancel and edit" : "Edit letter"}
          </button>
          {busy && (
            <button type="button" onClick={() => edit(blank)}>
              New letter
            </button>
          )}
        </>
      )}
    </nav>
  );
  return (
    <main
      ref={root}
      data-scene={scene}
      data-view={sent ? "inside" : "outside"}
      data-typing={typing}
      onWheel={() => run && play(false)}
      onTouchStart={() => run && play(false)}
      onKeyDown={(e) => {
        if (run && /^(Arrow|Page|Home|End| )/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) play(false);
      }}
    >
      <header className="bar">
        <span className="brand">
          <svg width="26" height="26" viewBox="0 0 40 40" aria-hidden="true">
            <path
              fill="currentColor"
              d="M20 0 9 15h5L5 26h7L2 36h36L28 26h7l-9-11h5Z"
            />
            <path
              stroke="var(--ink)"
              strokeWidth="2"
              fill="none"
              d="M11 25l9 6 9-6"
            />
          </svg>
          North Pole<span className="more"> Gift Post</span>
        </span>
        {recorded && <output className="recorded">{recorded}</output>}
        <button
          type="button"
          className="sound"
          aria-pressed={sound}
          onClick={() => {
            const on = listen(!sound);
            hear(on);
            if (on) sounds.pencil();
          }}
        >
          Sound {sound ? "on" : "off"}
        </button>
      </header>
      <div className="world">
        <div className="outside" inert={sent}>
          <div className="sky" aria-hidden="true">
            <i className="moon" />
          </div>
          <img className="hills" src="/world/hills.svg" alt="" />
          <div className="stage">
            <img
              className="facade"
              src="/world/post.svg"
              alt=""
              width="1000"
              height="900"
            />
            <div className="sign">
              <h1>
                North <span>Pole</span>
              </h1>
              <p>3 AI elves · 1 gift</p>
            </div>
            {elves.map((id) => (
              <div key={id} className={"win " + id}>
                <Figure id={id} pose="reading" />
              </div>
            ))}
          </div>
          <img className="snow" src="/world/snow.svg" alt="" />
          <p className="intro">
            <strong>Which gift will Santa pick?</strong>
            Invent someone and set a budget. Read the elves’ debate, then make your prediction.
          </p>
          <article
            className="lectern"
            ref={!sent ? paper : undefined}
            tabIndex={-1}
            aria-label="Your letter to Santa"
          >
            <Postmark />
            <form
              onInput={() => {
                warn("");
                type(true);
              }}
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
                placeholder="Invent someone. What do they love? What do they already own?"
                value={input.text}
                onChange={(e) => set({ ...input, text: e.target.value })}
              />
              <div className="aside">
                <div className="samples">
                  Borrow a letter{" "}
                  {examples.map((ex, i) => (
                    <button
                      key={ex.text}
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
                <div className="counter">{input.text.length} / 500</div>
              </div>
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
              <label className="gift-opt">
                <input
                  type="checkbox"
                  checked={makeGift}
                  onChange={(e) => requestGift(e.target.checked)}
                />
                Also wrap a playable gift: three envelopes to give, play or print
              </label>
              {error && !sent && <p role="alert">{error}</p>}
              <button type="submit" className="primary">
                Send to the workshop <Plane />
              </button>
              <p id="privacy">
                Imaginary people only. An AI provider reads your letter.
              </p>
            </form>
          </article>
        </div>
        <div className="inside" inert={!sent}>
          <div className="wall" aria-hidden="true" />
          <article
            ref={sent ? paper : undefined}
            tabIndex={-1}
            className="council"
            aria-label={open ? "Santa’s reply" : "Gift council"}
          >
            <h1 className="sr">{open ? "Santa’s verdict" : "Gift council"}</h1>
            <output className="sr" aria-atomic="true">
              {heard}
            </output>
            <div className="wallrow">
              <div className="pinned">
                <Sheet input={input} evidence={hot} />
              </div>
              <div className="hatch">
                {v && (
                  <Envelope
                    open={open}
                    innerRef={seal}
                    onOpen={() => {
                      if (open) {
                        reveal(false);
                        return;
                      }
                      sounds.crack();
                      sounds.verdict();
                      play(false);
                      reveal(true);
                    }}
                  />
                )}
                <Porthole state={state} />
              </div>
            </div>
            {fail && (
              <div className="note" role="alert">
                <p>{error}</p>
                <div className="remedy">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => void submit()}
                  >
                    Resend
                  </button>
                  <button type="button" onClick={() => void submit(true)}>
                    Watch a recorded council
                  </button>
                </div>
              </div>
            )}
            <div className="stack">
              <div
                className="desks"
                ref={zone}
                data-live={live ? "yes" : "no"}
                data-open={open}
              >
                {elves.map((id) => {
                  const tag = book.tags.find((t) => t.id === id);
                  const i = notes.findIndex((n) => n.target === id);
                  const note = notes[i];
                  const here = live?.i === i && i >= 0;
                  const stamp =
                    note && here && !live?.phase
                      ? { text: "Objection", good: false }
                      : note && landed(i)
                        ? {
                            text: marks[note.outcome],
                            good: note.outcome !== "concede",
                          }
                        : undefined;
                  return (
                    <Desk
                      key={id}
                      id={id}
                      tag={tag}
                      note={note}
                      index={i}
                      pose={pose(id)}
                      look={gaze(id)}
                      involved={id === speakerNow || id === listenerNow}
                      stamp={stamp}
                      gone={!!note && landed(i) && note.outcome === "concede"}
                      backed={choice === id}
                      winner={winner?.id === id}
                      canBack={!!v && !open && !fail}
                      from={note ? place[note.speaker] - place[id] : 0}
                      liveAt={here ? live?.phase : undefined}
                      onBack={() => choose(choice === id ? undefined : id)}
                      onElf={() => {
                        play(false);
                        goStep(END);
                        look(id);
                      }}
                      onSpot={spot}
                    />
                  );
                })}
                <Strings notes={notes} live={live} zone={zone} hidden={open} />
              </div>
              {winner && v && (
                <Reply
                  v={v}
                  tag={winner}
                  book={book}
                  choice={choice}
                  innerRef={reply}
                >
                  {edits}
                </Reply>
              )}
            </div>
            <footer className="ledge">
              {status && <p className="status">{status}</p>}
              {!open && edits}
            </footer>
            {turns.length > 0 && (
              <Archive turns={turns} pause={() => play(false)} input={input} />
            )}
          </article>
          <div className="floor" aria-hidden="true" />
        </div>
      </div>
    </main>
  );
}
