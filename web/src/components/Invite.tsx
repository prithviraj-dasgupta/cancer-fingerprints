"use client";

import { useState } from "react";
import { challenge } from "@/lib/challenge";

/** Opens the phone's share menu with the player's score, or copies the message where there isn't one. */
export function Invite({ first, rounds }: { first: number; rounds: number }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null); // clipboard blocked: show the link instead

  const invite = async () => {
    const { text, url } = challenge(first, rounds, window.location.origin);
    if (navigator.share) {
      try {
        return await navigator.share({ text, url });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // closed the menu
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setManual(url);
    }
  };

  return (
    <>
      <button className="button" onClick={invite}>
        <span aria-live="polite">{copied ? "Copied, now paste it" : "Challenge a friend"}</span>
      </button>
      {manual && (
        <label className="manual">
          Copy this link:
          <input readOnly autoFocus value={manual} onFocus={(e) => e.currentTarget.select()} />
        </label>
      )}
    </>
  );
}
