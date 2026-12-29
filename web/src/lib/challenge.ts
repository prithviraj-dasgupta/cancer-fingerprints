/** The "Challenge a friend" message: the score travels in the link, so nothing about a player is stored. */
export function challenge(first: number, rounds: number, origin: string): { text: string; url: string } {
  const text =
    first === rounds
      ? `I matched ${rounds} out of ${rounds} real tumours to what damaged their DNA, all on my first try. Can you?`
      : `I matched ${first} out of ${rounds} real tumours to what damaged their DNA on my first try. Can you beat me?`;
  return { text, url: `${origin}/?beat=${first}` };
}

/** The friend's score from a challenge link, or null if there is none or it makes no sense. */
export function friendScore(search: string, rounds: number): number | null {
  const beat = new URLSearchParams(search).get("beat");
  return beat !== null && /^\d$/.test(beat) && Number(beat) <= rounds ? Number(beat) : null;
}
