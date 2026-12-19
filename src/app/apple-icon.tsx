import { ImageResponse } from "next/og";
import { BULL_PATH, BULL_VIEWBOX } from "@/components/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS adds its own rounded corners, so this one is a plain square.
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", background: "#0A0A0A", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={128} height={84} viewBox={BULL_VIEWBOX}>
        <path fill="#F2B705" d={BULL_PATH} />
      </svg>
    </div>,
    size,
  );
}
