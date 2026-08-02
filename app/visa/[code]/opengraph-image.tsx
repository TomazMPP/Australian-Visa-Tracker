import { ImageResponse } from "next/og";
import { getLatestTimesForVisa, getVisaByCode } from "@/lib/queries";
import { formatDays, visaTitle } from "@/lib/format";

export const dynamic = "force-dynamic";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Current processing times for this Australian visa";

export default function OgImage({ params }: { params: { code: string } }) {
  const visa = getVisaByCode(params.code);
  const latest = visa ? getLatestTimesForVisa(visa.id) : [];
  const primary = latest[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f9f9f7",
          color: "#0b0b0b",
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
              background: "#2a78d6",
              borderRadius: 10,
            }}
          />
          <div style={{ display: "flex", fontWeight: 700 }}>
            Australian Visa Tracker
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", color: "#52514e", fontSize: 30 }}>
            {`Subclass ${params.code}`}
          </div>
          <div style={{ display: "flex", fontSize: 60, fontWeight: 700, lineHeight: 1.1 }}>
            {`${visa ? visaTitle(visa.name) : "Australian visa"} processing time`}
          </div>
        </div>

        {primary ? (
          <div style={{ display: "flex", gap: 56, color: "#52514e", fontSize: 26 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", color: "#0b0b0b", fontSize: 44, fontWeight: 700 }}>
                {formatDays(primary.percent_50)}
              </div>
              <div style={{ display: "flex" }}>half of applications</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", color: "#0b0b0b", fontSize: 44, fontWeight: 700 }}>
                {formatDays(primary.percent_90)}
              </div>
              <div style={{ display: "flex" }}>9 in 10 applications</div>
            </div>
            {latest.length > 1 ? (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", color: "#0b0b0b", fontSize: 44, fontWeight: 700 }}>
                  {`${latest.length}`}
                </div>
                <div style={{ display: "flex" }}>streams tracked</div>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ display: "flex", color: "#52514e" }}>
            Current and historical processing times, updated daily
          </div>
        )}
      </div>
    ),
    size
  );
}
