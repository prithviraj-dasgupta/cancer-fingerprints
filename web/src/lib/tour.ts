/** How the first-visit tour hears what the visitor does, without the page's parts knowing about the tour. */
export type TourSignal = "start" | "tobacco" | "uv" | "background" | "match" | "miss" | "next";

const bus = typeof window === "undefined" ? null : new EventTarget();

export const tell = (signal: TourSignal) => bus?.dispatchEvent(new CustomEvent("tour", { detail: signal }));

export function listen(hear: (signal: TourSignal) => void): () => void {
  const on = (e: Event) => hear((e as CustomEvent<TourSignal>).detail);
  bus?.addEventListener("tour", on);
  return () => bus?.removeEventListener("tour", on);
}
