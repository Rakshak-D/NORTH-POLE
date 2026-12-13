import type { Elf } from "../lib/letter";
export function Postmark() {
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
const tree =
  "M24 4l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1zM24 17l-9 10h4l-7 8h10v5h4v-5h10l-7-8h4Z";
// Drawn as two halves so it can really break.
export function Seal({ cracked = false }) {
  return (
    <span className={cracked ? "wax cracked" : "wax"} aria-hidden="true">
      {["left", "right"].map((half) => (
        <svg key={half} className={half} viewBox="-12 -12 72 72">
          <path
            className="rim"
            d="M24-10C36-12 44-4 51 2s9 14 8 24-5 17-12 24-15 9-24 9-18-1-25-8S-10 35-10 25-8 8-1 1 12-9 24-10Z"
          />
          <circle className="well" cx="24" cy="24" r="25" />
          <path className="tree" d={tree} />
        </svg>
      ))}
    </span>
  );
}
export function Plane() {
  return (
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
  );
}
export type Pose = "idle" | "reading" | "speaking" | "facing" | "sorry" | "won";
export function Figure({
  id,
  pose = "idle",
  words = 0,
  lean = 0,
}: {
  id: Elf | "Santa";
  pose?: Pose;
  words?: number;
  lean?: number;
}) {
  return (
    <span
      className={"figure " + id + " " + pose}
      style={
        {
          "--lean": lean,
          "--beats": Math.max(3, Math.round(words * 0.3)),
          viewTransitionName: id,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <i key={pose + words} />
    </span>
  );
}
export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: ((i * 37) % 100) + "%",
              "--size": 5 + ((i * 7) % 8) + "px",
              "--drift": ((i * 13) % 9) - 4 + "vw",
              animationDelay: ((i * 0.43) % 5).toFixed(2) + "s",
              animationDuration: 6 + ((i * 5) % 6) + "s",
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
