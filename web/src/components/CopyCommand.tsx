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
      range.selectNodeContents(code.current!.lastElementChild!);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      setDone("selected");
    }
  };
  return (
    <div className="mt-6 flex items-center gap-2 rounded-xl border border-line bg-surface py-1.5 pr-1.5 pl-4">
      <code ref={code} tabIndex={0} className="min-w-0 flex-1 overflow-x-auto font-mono text-sm whitespace-nowrap text-ink [scrollbar-width:none]">
        <span aria-hidden="true" className="text-dim select-none">$ </span>
        <span>{text}</span>
      </code>
      <button
        onClick={copy}
        className="press h-10 shrink-0 rounded-lg border border-line px-3.5 text-sm font-semibold hover:border-white/25 hover:bg-white/5 pointer-coarse:h-11"
      >
        <span aria-live="polite">{done === "copied" ? "Copied" : done === "selected" ? "Selected, copy it" : "Copy"}</span>
      </button>
    </div>
  );
}
