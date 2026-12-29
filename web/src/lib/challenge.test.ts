import { describe, expect, it } from "vitest";
import { challenge, friendScore } from "./challenge";

describe("challenge a friend", () => {
  it("sends the score there and back in the link", () => {
    for (let n = 0; n <= 4; n++) {
      const { text, url } = challenge(n, 4, "https://example.org");
      expect(text).toContain(`${n} out of 4`);
      expect(friendScore(new URL(url).search, 4)).toBe(n);
    }
  });
  it("ignores scores that can't be real", () => {
    for (const s of ["", "?beat=", "?beat=5", "?beat=-1", "?beat=<b>", "?beat=04"]) expect(friendScore(s, 4)).toBeNull();
  });
});
