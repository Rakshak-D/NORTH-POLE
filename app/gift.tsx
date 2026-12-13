import { useMemo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dedication, type Parcel } from "../lib/adventure";
import { look, mark, tokens } from "../lib/keepsake";
import { postDocument } from "./post";
import "./gift.css";

type Props = {
  prop: string;
  parcel: Parcel;
  save: (gift: Parcel) => void;
};
type Stage = "wrap" | "untie" | "table" | "play";

// Authored line art, never model text. The ribbon colours echo the three elves.
function Box({ title, untied }: { title: string; untied: boolean }) {
  return (
    <svg
      className="gp-box"
      data-untied={untied || undefined}
      viewBox="0 0 320 300"
      role="img"
      aria-label={"A wrapped parcel tagged " + title}
    >
      <g className="env e1">
        <rect x="104" y="70" width="112" height="76" rx="4" />
        <path d="M104 74l56 40 56-40" />
        <circle cx="160" cy="116" r="9" />
      </g>
      <g className="env e2">
        <rect x="104" y="70" width="112" height="76" rx="4" />
        <path d="M104 74l56 40 56-40" />
        <circle cx="160" cy="116" r="9" />
      </g>
      <g className="env e3">
        <rect x="104" y="70" width="112" height="76" rx="4" />
        <path d="M104 74l56 40 56-40" />
        <circle cx="160" cy="116" r="9" />
      </g>
      <rect className="body" x="60" y="128" width="200" height="140" rx="6" />
      <g className="lid">
        <rect
          className="lidtop"
          x="50"
          y="100"
          width="220"
          height="44"
          rx="6"
        />
        <rect className="rv" x="148" y="100" width="24" height="44" />
        <g className="bow">
          <path d="M160 100c-30-46-70-26-48-4 10 10 30 6 48 4z" />
          <path d="M160 100c30-46 70-26 48-4-10 10-30 6-48 4z" />
          <circle cx="160" cy="100" r="9" />
        </g>
      </g>
      <rect className="rv band" x="148" y="144" width="24" height="124" />
      <g className="tag">
        <path d="M222 150l36 12-8 40-36-12z" />
        <circle cx="228" cy="158" r="3" />
      </g>
    </svg>
  );
}

export function GiftPost({ prop, parcel, save }: Props) {
  const [stage, go] = useState<Stage>("wrap");
  const [note, write] = useState(parcel.note);
  const theme = useMemo(() => look(parcel.story), [parcel.story]);
  const documentText = useMemo(
    () =>
      stage === "play"
        ? postDocument(parcel.story, crypto.randomUUID(), parcel.note, prop)
        : "",
    [parcel, stage, prop],
  );
  const [visible, setVisible] = useState(false);
  const seen = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef<HTMLIFrameElement>(null);
  // Escape pressed inside the sandboxed game cannot reach the dialog by itself.
  useEffect(() => {
    if (stage !== "play") return;
    const listen = (e: MessageEvent) => {
      if (
        e.source === frame.current?.contentWindow &&
        e.data === "north-pole:close"
      )
        setVisible(false);
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [stage]);
  useEffect(() => {
    if (!visible) return;
    const box = dialog.current!;
    const button = trigger.current;
    box.showModal();
    return () => {
      clearTimeout(timer.current);
      box.close();
      button?.focus({ preventScroll: true });
    };
  }, [visible]);
  useEffect(() => {
    if (!visible) return;
    dialog.current
      ?.querySelector<HTMLElement>("[data-first]")
      ?.focus({ preventScroll: true });
  }, [stage, visible]);
  const show = () => {
    // The ribbon ceremony happens once; opening the gift again returns to the table.
    go(seen.current ? "table" : "wrap");
    setVisible(true);
  };
  const close = () => setVisible(false);
  function untie() {
    seen.current = true;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return go("table");
    go("untie");
    timer.current = setTimeout(() => go("table"), 1150);
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([documentText], { type: "text/html;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "North-Pole-Story.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const ok = dedication.safeParse(note).success;
  const story = parcel.story;
  const style = Object.fromEntries(
    tokens(theme.palette)
      .split(";")
      .map((kv) => kv.split(":") as [string, string]),
  ) as React.CSSProperties;
  const icon = { __html: mark(theme.motif, 30) };
  return (
    <>
      <button ref={trigger} type="button" className="make-gift" onClick={show}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M3 10h18v11H3zM2 6h20v4H2zM12 6v15M12 6c-2-4-6-4-6-1.5S10 6 12 6zM12 6c2-4 6-4 6-1.5S14 6 12 6z" />
        </svg>
        Open story gift
      </button>
      {visible &&
        createPortal(
          <dialog
            ref={dialog}
            className="gift-post"
            data-stage={stage}
            style={style}
            aria-label="Story gift"
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
          >
            <div className="gift-tools">
              <button
                type="button"
                className="gp-quiet"
                data-first={stage === "play" ? "" : undefined}
                onClick={close}
              >
                <span aria-hidden="true">‹</span> Back to Santa
              </button>
              {stage === "play" && (
                <div className="gp-tool-set">
                  <button
                    type="button"
                    className="gp-quiet"
                    onClick={() => go("table")}
                  >
                    Edit note
                  </button>
                  <button type="button" onClick={download}>
                    Save offline game
                  </button>
                </div>
              )}
            </div>
            {stage === "play" ? (
              <iframe
                title="Three-envelope story game"
                ref={frame}
                srcDoc={documentText}
                sandbox="allow-scripts allow-modals"
                referrerPolicy="no-referrer"
              />
            ) : stage === "table" ? (
              <section
                className="gp-table"
                aria-label="Giver’s review"
                data-first=""
                tabIndex={0}
              >
                <div className="gp-table-head">
                  <span className="gp-emblem" dangerouslySetInnerHTML={icon} />
                  <div>
                    <small>For the giver · Before you hand it over</small>
                    <h2>{story.title}</h2>
                  </div>
                </div>
                <div className="gp-trio">
                  <article>
                    <b>1 · The code</b>
                    <p>
                      Spells <strong className="gp-word">{story.word}</strong>
                    </p>
                  </article>
                  {[story.left, story.right].map((path, i) => (
                    <article key={path.place}>
                      <b>
                        {i === 0 ? "2a" : "2b"} · {path.place}
                      </b>
                      <p>{path.mystery}</p>
                      <p className="gp-twist">
                        <em>Then:</em> {path.twist}
                      </p>
                    </article>
                  ))}
                </div>
                <p className="gp-check">
                  {story.mode === "mosaic"
                    ? "They will draw in two colours with a finger."
                    : "They will pass one last word between two voices."}{" "}
                  Imaginary prop: <strong>{prop}</strong>. Check both paths suit
                  them.
                </p>
                <div className="gp-sign">
                  <label htmlFor="personal">
                    Your note, opened last{" "}
                    <span>{note.length}/120 · optional</span>
                  </label>
                  <input
                    id="personal"
                    maxLength={120}
                    value={note}
                    onChange={(e) => write(e.target.value)}
                    autoComplete="off"
                    placeholder="A line that is only yours…"
                  />
                  {!ok && (
                    <p role="alert" className="gp-warn">
                      Keep the note family friendly, in plain text without
                      contact details or links.
                    </p>
                  )}
                </div>
                <div className="gp-seal-row">
                  <button
                    type="button"
                    className="primary"
                    disabled={!ok}
                    onClick={() => {
                      save({ ...parcel, note: note.trim() });
                      go("play");
                    }}
                  >
                    Wrap and play
                  </button>
                  <p>
                    Only the game and your note go in the file. Leave out
                    personal details.
                  </p>
                </div>
              </section>
            ) : (
              <section className="gp-ceremony" aria-label="The elves’ parcel">
                <p className="gp-eyebrow">
                  {stage === "wrap"
                    ? "The elves wrapped something"
                    : "Three envelopes, one for each elf"}
                </p>
                <Box title={story.title} untied={stage === "untie"} />
                <h2>
                  {stage === "wrap"
                    ? "For someone you had in mind"
                    : story.title}
                </h2>
                {stage === "wrap" ? (
                  <button
                    type="button"
                    className="primary"
                    data-first=""
                    onClick={untie}
                  >
                    Untie the ribbon
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary"
                    data-first=""
                    onClick={() => {
                      clearTimeout(timer.current);
                      go("table");
                    }}
                  >
                    Look inside
                  </button>
                )}
              </section>
            )}
          </dialog>,
          document.body,
        )}
    </>
  );
}
