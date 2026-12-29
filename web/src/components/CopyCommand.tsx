"use client";

import { useRef, useState } from "react";

/** A shell command with a copy button. */
export function CopyCommand({ text }: { text: string }) {
  const [done, setDone] = useState<"copied" | "selected" | null>(null);
  const code = useRef<HTMLElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone("copied");
      window.setTimeout(() => setDone(null), 1600);
    } catch {
      // clipboard blocked: select the command so a long-press or Cmd+C copies it
      const range = document.createRange();
      range.selectNodeContents(code.current!);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      setDone("selected");
    }
  };
  return (
    <div className="copy">
      <code ref={code} tabIndex={0}>
        {text}
      </code>
      <button className="button" onClick={copy}>
        <span aria-live="polite">
          {done === "copied" ? "Copied" : done === "selected" ? "Selected, copy it" : "Copy"}
        </span>
      </button>
    </div>
  );
}
