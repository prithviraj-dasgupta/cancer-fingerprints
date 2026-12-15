import { ImageResponse } from "next/og";

export const alt = "Cancer Fingerprints: what left its mark on a tumour's DNA?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// An illustrative fingerprint: bar heights are decorative, not real data.
const BARS = [10, 16, 12, 8, 14, 36, 22, 12, 9, 16, 62, 30, 14, 10, 12, 8, 20, 14, 11, 9, 8, 14, 10, 7];
const COLOURS = ["#45a8ec", "#d6d6db", "#ef5a5a", "#8d8a99", "#7cc46e", "#f2a7c9"];

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#151517",
        padding: "64px 72px",
        color: "#ededed",
      }}
    >
      <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#ededed" }}>Cancer Fingerprints</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>
          Every cancer leaves fingerprints in its DNA.
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: "#a1a1a1" }}>
          Explore real tumours and see what their mutation patterns are consistent with.
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 70 }}>
          {BARS.map((h, i) => (
            <div
              key={i}
              style={{ display: "flex", width: 14, height: h, borderRadius: 3, background: COLOURS[Math.floor(i / 4)] }}
            />
          ))}
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a1a1a1" }}>Education and research only</div>
      </div>
    </div>,
    size,
  );
}
