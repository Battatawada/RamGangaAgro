import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const shareSize = { width: 1200, height: 630 };
export const shareContentType = "image/png";
export const shareAlt =
  "Ram Ganga Naturals. Raktshali rice and wheat at Mamoni, Baran, Rajasthan.";

export function shareImageLines(input?: { title?: string; description?: string }) {
  return {
    title:
      input?.title ??
      "Raktshali rice and wheat at Mamoni, Baran, Rajasthan.",
    description:
      input?.description ??
      "Ram Ganga Naturals grows Raktshali rice and wheat in Baran district, Rajasthan.",
  };
}

/** The sharing card. It uses the approved line and no photograph. */
export function shareImage(input?: { title?: string; description?: string }) {
  const logo = readFileSync(join(process.cwd(), "public", "rg-logo.png")).toString("base64");
  const { title, description } = shareImageLines(input);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F4EFE6",
          padding: "56px",
          color: "#1C1915",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={"data:image/png;base64," + logo} alt="" width={110} height={110} style={{ marginRight: 24 }} />
          <div
            style={{
              fontSize: 30,
              letterSpacing: "0.18em",
              color: "#1C3328",
            }}
          >
            RAM GANGA NATURALS
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 60,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              maxWidth: "920px",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#3A342C",
              marginTop: "24px",
              maxWidth: "760px",
            }}
          >
            {description}
          </div>
        </div>
      </div>
    ),
    shareSize,
  );
}
