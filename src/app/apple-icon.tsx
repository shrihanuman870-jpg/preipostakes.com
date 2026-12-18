import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS adds its own rounded corners, so this one is square with a navy background.
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", background: "#0B1B2B", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 120, height: 120, borderRadius: 28, background: "#E9C46A", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 9, paddingBottom: 28 }}>
        <div style={{ width: 14, height: 26, background: "#0B1B2B", borderRadius: 2 }} />
        <div style={{ width: 14, height: 41, background: "#0B1B2B", borderRadius: 2 }} />
        <div style={{ width: 14, height: 58, background: "#0B1B2B", borderRadius: 2 }} />
      </div>
    </div>,
    size,
  );
}
