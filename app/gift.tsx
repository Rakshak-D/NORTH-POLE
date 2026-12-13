import { useMemo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dedication, type Parcel } from "../lib/adventure";
import { postDocument } from "./post";
import "./gift.css";

type Props = {
  prop: string;
  parcel: Parcel;
  save: (gift: Parcel) => void;
};

export function GiftPost({ prop, parcel, save }: Props) {
  const [review, edit] = useState(true);
  const [note, write] = useState(parcel.note);
  const documentText = useMemo(
    () =>
      !review
        ? postDocument(parcel.story, crypto.randomUUID(), parcel.note, prop)
        : "",
    [parcel, review, prop],
  );
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!visible) return;
    const box = dialog.current!;
    const button = trigger.current;
    box.showModal();
    return () => {
      box.close();
      button?.focus({ preventScroll: true });
    };
  }, [visible]);
  const close = () => setVisible(false);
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
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="make-gift"
        onClick={() => setVisible(true)}
      >
        Open story gift
      </button>
      {visible &&
        createPortal(
          <dialog
            ref={dialog}
            className="gift-post"
            aria-label="Story gift"
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
          >
            <div className="gift-tools">
              <button type="button" onClick={close}>
                Back to Santa
              </button>
              {documentText && (
                <>
                  <button type="button" onClick={() => edit(true)}>
                    Review
                  </button>
                  <button type="button" onClick={download}>
                    Save offline game
                  </button>
                </>
              )}
            </div>
            {documentText ? (
              <iframe
                title="Three-envelope story game"
                srcDoc={documentText}
                sandbox="allow-scripts allow-modals"
                referrerPolicy="no-referrer"
              />
            ) : (
              <section
                className="gift-intro"
                aria-label="Giver’s review"
                tabIndex={0}
              >
                <small>For the giver · Check both paths</small>
                <h2>{parcel.story.title}</h2>
                <p>
                  Imaginary prop · <strong>{prop}</strong> ·{" "}
                  {parcel.story.mode === "mosaic"
                    ? "Draw in two colours"
                    : "Pass the last word"}{" "}
                  · Answer <strong>{parcel.story.word}</strong>
                </p>
                {[parcel.story.left, parcel.story.right].map((path) => (
                  <p key={path.place}>
                    <strong>{path.place}</strong>
                    <br />
                    {path.mystery} {path.twist}
                  </p>
                ))}
                <p>{parcel.story.invitation}</p>
                <label htmlFor="personal">
                  Your note for the last envelope (optional)
                </label>
                <input
                  id="personal"
                  maxLength={120}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                  autoComplete="off"
                  placeholder="A moment you’d like to share…"
                />
                <p>
                  Save before starting a new letter. Printing uses paper and
                  ink. Only the game and your note go in the file. Leave out
                  personal details. Check that both paths suit the recipient.
                </p>
                {!dedication.safeParse(note).success && (
                  <p role="alert">
                    Keep the note family friendly, in plain text without contact
                    details or links.
                  </p>
                )}
                <button
                  type="button"
                  disabled={!dedication.safeParse(note).success}
                  onClick={() => {
                    save({ ...parcel, note: note.trim() });
                    edit(false);
                  }}
                >
                  Wrap and play
                </button>
              </section>
            )}
          </dialog>,
          document.body,
        )}
    </>
  );
}
