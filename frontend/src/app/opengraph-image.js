import { ImageResponse } from "next/og";

export const alt = "RepForge: workout log and progress tracker";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0d0f13",
          color: "#eceff3",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 700, fontFamily: "serif", letterSpacing: -1 }}>
            RepForge
          </div>
          <div style={{ fontSize: 28, color: "#9aa3b2", maxWidth: 760 }}>
            Log sets in seconds with last session numbers ready.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#161a21",
            border: "1px solid #252b35",
            borderRadius: 12,
            padding: 28,
            gap: 14,
          }}
        >
          <div style={{ display: "flex", fontSize: 22, color: "#9aa3b2" }}>
            <div style={{ width: 90 }}>Set</div>
            <div style={{ width: 180 }}>Prev</div>
            <div style={{ width: 140 }}>kg</div>
            <div style={{ width: 140 }}>Reps</div>
            <div style={{ flex: 1 }}>Done</div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 24,
              backgroundColor: "rgba(239, 106, 82, 0.14)",
              borderLeft: "4px solid #ef6a52",
              padding: "10px 12px",
              borderRadius: 6,
            }}
          >
            <div style={{ width: 86 }}>1</div>
            <div style={{ width: 180, color: "#9aa3b2" }}>70 x 10</div>
            <div style={{ width: 140, fontWeight: 700 }}>72.5</div>
            <div style={{ width: 140, fontWeight: 700 }}>10</div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M20 6L9 17L4 12"
                  stroke="#ef6a52"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 24, padding: "8px 12px", color: "#9aa3b2" }}>
            <div style={{ width: 86 }}>2</div>
            <div style={{ width: 180 }}>70 x 9</div>
            <div style={{ width: 140 }}>70</div>
            <div style={{ width: 140 }}>9</div>
            <div style={{ display: "flex", alignItems: "center", paddingLeft: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: 1, backgroundColor: "#9aa3b2" }} />
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
