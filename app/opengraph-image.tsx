import { ImageResponse } from "next/og";
import { getKpis } from "@/lib/queries";
import { formatDays } from "@/lib/format";

export const dynamic = "force-dynamic";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "Australian Visa Tracker: processing times for 70 visa subclasses, updated daily";

export default function OgImage() {
  const kpis = getKpis();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f4efe4",
          color: "#1d2a22",
          padding: 72,
          fontSize: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              width: 44,
              height: 44,
              background: "#2f6b52",
              borderRadius: 10,
            }}
          />
          <div style={{ display: "flex", fontWeight: 700 }}>
            Australian Visa Tracker
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
            How long will your Australian visa take?
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#4a5547" }}>
            {`Daily processing times for ${kpis.trackedVisas} subclasses, with history`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 56, color: "#4a5547", fontSize: 26 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", color: "#1d2a22", fontSize: 40, fontWeight: 700 }}>
              {formatDays(kpis.medianDays)}
            </div>
            <div style={{ display: "flex" }}>median wait, 90% processed</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", color: "#1d2a22", fontSize: 40, fontWeight: 700 }}>
              {`${kpis.trackedStreams}`}
            </div>
            <div style={{ display: "flex" }}>visa streams tracked</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
