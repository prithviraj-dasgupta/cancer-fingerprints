"""Draw the fingerprint the website is built around: evenly spaced ridges, one point per DNA letter.

A fingerprint's ridge directions follow a simple rule (Sherlock and Monro, 1993): loops turn the
ridges one way, deltas the other. This traces lines through that field and drops a point every
letter-width. It is a drawing, not data. Run:  python web/scripts/make_print.py
"""

import json
import math
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "src/lib/print.json"
W, H, SEP, STEP = 40.0, 52.0, 1.42, 0.25  # sizes are in letter-widths
CORES = [(-0.6, -3.2), (1.0, 1.8)]
DELTAS = [(-17.5, 15.5), (18.5, 14.0)]


def inside(x, y):
    # an egg: slightly narrower at the top
    k = 1.0 - 0.10 * (-y / (H / 2) if y < 0 else 0)
    return (abs(x) / (W / 2 * k)) ** 2.3 + (abs(y) / (H / 2)) ** 2.3 < 1


def angle(x, y):
    a = sum(math.atan2(y - cy, x - cx) for cx, cy in CORES)
    a -= sum(math.atan2(y - dy, x - dx) for dx, dy in DELTAS)
    return 0.5 * a + 0.05 * math.sin(x * 0.35 + 1) + 0.05 * math.sin(y * 0.3)


grid = {}


def near(x, y, d):
    gx, gy = int(x // SEP), int(y // SEP)
    for i in range(gx - 1, gx + 2):
        for j in range(gy - 1, gy + 2):
            for px, py in grid.get((i, j), ()):
                if (px - x) ** 2 + (py - y) ** 2 < d * d:
                    return True
    return False


def trace(sx, sy):
    out = {0: (sx, sy)}
    for sign in (1, -1):
        x, y = sx, sy
        prev = None
        k = 0
        while abs(k) < 900:
            a = angle(x, y)
            dx, dy = math.cos(a), math.sin(a)
            if prev is None:
                dx, dy = dx * sign, dy * sign
            elif dx * prev[0] + dy * prev[1] < 0:
                dx, dy = -dx, -dy
            prev = (dx, dy)
            x, y, k = x + dx * STEP, y + dy * STEP, k + sign
            if not inside(x, y) or near(x, y, SEP * 0.72):
                break
            # do not run into itself (spirals)
            if any(
                abs(k - q) > 14 and (px - x) ** 2 + (py - y) ** 2 < (SEP * 0.8) ** 2
                for q, (px, py) in out.items()
            ):
                break
            out[k] = (x, y)
    return [out[k] for k in sorted(out)]


lines, queue = [], [(0.2, -0.6)]
while queue:
    sx, sy = queue.pop(0)
    if not inside(sx, sy) or near(sx, sy, SEP * 0.97):
        continue
    pts = trace(sx, sy)
    if len(pts) < 3 / STEP:
        continue
    for x, y in pts:
        grid.setdefault((int(x // SEP), int(y // SEP)), []).append((x, y))
    lines.append(pts)
    for i in range(0, len(pts) - 1, 3):
        (x, y), (x2, y2) = pts[i], pts[i + 1]
        n = math.hypot(x2 - x, y2 - y)
        nx, ny = -(y2 - y) / n * SEP, (x2 - x) / n * SEP
        queue += [(x + nx, y + ny), (x - nx, y - ny)]

per = int(1 / STEP)
out = []
for pts in lines:
    if pts[0][0] > pts[-1][0]:
        pts = pts[::-1]  # read left to right
    ridge = []
    for i in range(per // 2, len(pts) - 1, per):
        (x, y), (x2, y2) = pts[i - 1], pts[i + 1]
        ridge += [
            round(pts[i][0] + W / 2, 2),
            round(pts[i][1] + H / 2, 2),
            round(math.atan2(y2 - y, x2 - x), 2),
        ]
    out.append(ridge)
OUT.write_text(json.dumps({"w": W, "h": H, "ridges": out}, separators=(",", ":")) + "\n")
print(len(out), "ridges,", sum(len(r) // 3 for r in out), "letters")
