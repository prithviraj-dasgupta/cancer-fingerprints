"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { causeOf } from "@/lib/causes";
import { friendScore } from "@/lib/challenge";
import { tallBars, type Case, type RefKey } from "@/lib/references";
import { pct } from "@/lib/summary";
import { listen, tell } from "@/lib/tour";
import { Invite } from "./Invite";
import { Pattern } from "./Pattern";
import { Print } from "./Print";

type Suspect = Extract<RefKey, "tobacco" | "uv" | "mmr">;
type Pick = Suspect | "none";
// the first round is a warm-up: the two causes the visitor has just tried, with the tall bars marked
const WARM_UP: Pick[] = ["tobacco", "uv"];
const SUSPECTS: Pick[] = ["tobacco", "uv", "mmr", "none"];

const ROUND: { answer: Pick; organ: string; solved: (share: (k: string) => string) => string }[] = [
  {
    answer: "uv",
    organ: "skin cancer",
    solved: (s) => `This was a skin cancer. ${s("uv")} of its changes match sunlight.`,
  },
  {
    answer: "tobacco",
    organ: "lung cancer, smoker",
    solved: (s) => `This was a lung cancer, in someone who smoked. ${s("tobacco")} of its changes match smoke.`,
  },
  {
    answer: "mmr",
    organ: "bowel cancer",
    solved: (s) =>
      `This was a bowel cancer. ${s("mmr")} of its changes match broken DNA repair: the cell’s own spell-checker had stopped working.`,
  },
  {
    answer: "none",
    organ: "lung cancer, never smoked",
    solved: (s) =>
      `This was a lung cancer, in someone who never smoked. Only ${s("tobacco")} of its changes match smoke. ${s("apobec")} match enzymes our own cells make to fight viruses, which sometimes hit our DNA by mistake.`,
  },
];

const nameOf = (p: Pick) => (p === "none" ? "None of these" : causeOf(p).name);

// read once, because opening a tumour further down the page rewrites the address
let friend: number | null | undefined;
const friendOnce = () => (friend === undefined ? (friend = friendScore(location.search, ROUND.length)) : friend);
const never = () => () => {};

/** Match a real tumour's pattern to its likely cause: what the project does, played by hand. */
export default function Game({ refs, rounds }: { refs: Record<Suspect, number[]>; rounds: Case[][] }) {
  const [game, setGame] = useState(0); // a replay uses the next tumour in each round
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [wrong, setWrong] = useState<Pick[]>([]);
  const [first, setFirst] = useState(0);
  const theirs = useSyncExternalStore(never, friendOnce, () => null);
  const board = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const says = useRef<HTMLDivElement>(null);

  // Bring the answer into view and hand the keyboard on, because the button just pressed is now disabled
  useEffect(() => {
    if (!picked) return;
    const said = says.current?.firstElementChild;
    // on a phone the tour card offers the next step itself, so only the words need to stay in sight
    const card = matchMedia("(max-width: 55.99rem)").matches && document.documentElement.hasAttribute("data-tour");
    (card ? (said?.querySelector("p") ?? said) : said)?.scrollIntoView({ block: "nearest" });
    says.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [picked]);
  useEffect(() => {
    if (round > 0) count.current?.focus({ preventScroll: true });
  }, [round]);

  const restart = () => {
    setRound(0);
    setPicked(null);
    setWrong([]);
    setFirst(0);
  };
  const played = rounds.map((r) => r[game % r.length]);
  const over = round === rounds.length;
  const top = () => {
    const el = board.current;
    // only scroll if the top of the board has gone out of sight
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };
  // a replayed tour starts the game again too, and its last step can open the next round
  useEffect(
    () =>
      listen((s) => {
        if (s === "start") restart();
        if (s === "next") {
          setRound((r) => r + 1);
          setPicked(null);
          setWrong([]);
          top();
        }
      }),
    [],
  );

  if (over)
    return (
      <div className="game-over swap" ref={board}>
        <h3 tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>
          {first === rounds.length
            ? "Four out of four on your first try"
            : `All four solved, ${first === 0 ? "none" : first} on the first try`}
        </h3>
        {theirs !== null && (
          <p>
            <strong>
              {first > theirs
                ? `You beat your friend, who got ${theirs}.`
                : first === theirs
                  ? "That’s a draw with your friend."
                  : `Your friend got ${theirs}, so they win this one.`}
            </strong>
          </p>
        )}
        <p>
          You matched each tumour by eye. This project does the same with maths, and works out how much of each tumour
          matches each cause. Here are your four, coloured in that way.
        </p>
        <ul className="four">
          {played.map((c, i) => (
            <li key={c.id} className="card">
              <Print
                groups={c.groups}
                lens={false}
                instant
                label={`${ROUND[i].organ}: ${c.groups.map(([k, v]) => `${pct(v)} ${causeOf(k).inline}`).join(", ")}`}
              />
              <strong>{ROUND[i].organ.replace(/^./, (x) => x.toUpperCase())}</strong>
              <span>
                <i style={{ background: causeOf(c.groups[0][0]).colour }} />
                {pct(c.groups[0][1])} {causeOf(c.groups[0][0]).inline}
              </span>
            </li>
          ))}
        </ul>
        <div className="row">
          <Invite first={first} rounds={rounds.length} />
          <button
            className="button plain"
            onClick={() => {
              setGame(game + 1);
              restart();
              top();
            }}
          >
            Play again with new tumours
          </button>
        </div>
      </div>
    );

  const c = played[round];
  const { answer, solved } = ROUND[round];
  const done = picked === answer;
  const share = (k: string) => pct(c.groups.find(([g]) => g === k)?.[1] ?? 0);

  const pick = (p: Pick) => {
    setPicked(p);
    tell(p === answer ? "match" : "miss");
    if (p === answer) {
      if (!wrong.length) setFirst(first + 1);
    } else setWrong([...wrong, p]);
  };

  const warmUp = round === 0;
  const band = warmUp ? tallBars(c.pattern) : undefined;
  const mirrorKey: Suspect | null = picked && picked !== "none" ? picked : null;
  return (
    <div className="game" ref={board}>
      {theirs !== null && warmUp && (
        <p className="game-friend">Your friend got {theirs} out of 4 on their first try. Can you beat that?</p>
      )}
      <div className="game-chart card">
        <p className="card-top">
          <b className="game-count" tabIndex={-1} ref={count}>
            Tumour {round + 1} of {rounds.length}
          </b>
        </p>
        <div className="game-plot">
          <Pattern
            bars={c.pattern}
            mirror={mirrorKey && refs[mirrorKey]}
            colour={mirrorKey ? causeOf(mirrorKey).colour : undefined}
            band={band}
            label={
              mirrorKey
                ? `The tumour’s pattern above, and the pattern of ${causeOf(mirrorKey).inline} hanging below it`
                : "The tumour’s pattern as 96 bars"
            }
          />
          {band && (
            <span className="band-name" style={{ left: `${((band[1] + 2) / 96) * 100}%` }} aria-hidden="true">
              Tall bars
            </span>
          )}
        </div>
        <p className="game-key" data-empty={mirrorKey ? undefined : ""} aria-hidden="true">
          {mirrorKey ? (
            <>
              Top: the tumour. Below: <i style={{ background: causeOf(mirrorKey).colour }} />
              {causeOf(mirrorKey).inline}
            </>
          ) : (
            "Pick a suspect. Its pattern will hang here."
          )}
        </p>
      </div>
      <div className="game-side">
        <div className="suspects" data-warm-up={warmUp ? "" : undefined} role="group" aria-label="What damaged this tumour’s DNA?">
          {(warmUp ? WARM_UP : SUSPECTS).map((p) => (
            <button
              key={p}
              className="suspect"
              data-cause={p}
              data-state={done && p === answer ? "right" : wrong.includes(p) ? "wrong" : undefined}
              style={{ "--c": p === "none" ? "#17212b" : causeOf(p).colour } as React.CSSProperties}
              disabled={done || wrong.includes(p)}
              onClick={() => pick(p)}
            >
              {p === "none" ? <span className="suspect-none">?</span> : <Pattern bars={refs[p]} label="" />}
              <span>{nameOf(p)}</span>
            </button>
          ))}
        </div>
        <div className="game-says" aria-live="polite" ref={says}>
          {!picked && (
            <p key={round} className="swap">
              {warmUp
                ? "The grey band marks this tumour’s tall bars. Which cause has its tall bars there too?"
                : "Which one has its tall bars in the same places?"}
            </p>
          )}
          {picked && !done && (
            <p key={picked} className="swap">
              <strong>Not that one.</strong>{" "}
              {warmUp
                ? "The tallest smoke bars stand on the left, outside the grey band."
                : picked === "none"
                  ? "One of them does fit. Look at where the tallest bars stand."
                  : "A match looks like a reflection. Here the tall bars don’t line up."}
            </p>
          )}
          {done && (
            <div className="swap">
              <p>
                <strong>{answer === "none" ? "Right, none of them fit." : "That’s a match."}</strong> {solved(share)}
              </p>
              <button
                className="button"
                onClick={() => tell("next")}
              >
                {round + 1 === rounds.length ? "See your results" : "Next tumour"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
