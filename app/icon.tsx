import { ImageResponse } from "next/og";

// Default site icon — a plain emoji for now. Swappable later for an
// admin-uploaded image without touching anything else (just replace this
// file's contents, or add an admin setting that picks between them).
const SITE_ICON_EMOJI = "😊";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 44,
          background: "#fdeaf2",
          borderRadius: "50%",
        }}
      >
        {SITE_ICON_EMOJI}
      </div>
    ),
    { ...size },
  );
}
