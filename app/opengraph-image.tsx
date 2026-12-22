import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const alt = `${SITE_NAME} portfolio`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#2563eb", padding: 64 }}>
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            background: "#ffffff",
            border: "8px solid #000000",
            boxShadow: "20px 20px 0 #000000",
            padding: 64,
          }}
        >
          <div style={{ display: "flex", background: "#ffe600", border: "4px solid #000000", padding: "10px 24px", fontSize: 32, alignSelf: "flex-start" }}>
            qminh.com
          </div>
          <div style={{ display: "flex", marginTop: 36, fontSize: 104, fontWeight: 700 }}>{SITE_NAME}</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: 40, color: "#3f3f46" }}>Projects, blog, and gallery</div>
        </div>
      </div>
    ),
    size,
  );
}
