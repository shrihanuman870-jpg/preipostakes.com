import { ImageResponse } from "next/og";
import { BULL_PATH, BULL_VIEWBOX } from "@/components/brand";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// Browser tab, Google results and Android: gold bull on black, rounded.
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", borderRadius: 112, background: "#0A0A0A", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={380} height={250} viewBox={BULL_VIEWBOX}>
        <path fill="#F2B705" d={BULL_PATH} />
      </svg>
    </div>,
    size,
  );
}
