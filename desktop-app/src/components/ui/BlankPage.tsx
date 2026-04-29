import { T, serif, mono, sans } from "../../lib/tokens";
import type { ReactNode } from "react";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

export default function BlankPage({ eyebrow, title, subtitle, children }: Props) {
  return (
    <div style={{ position: "relative", minHeight: "100vh", paddingBottom: 100 }}>
      {/* Header Container */}
      <div style={{ padding: "24px 0 56px" }}>
        {eyebrow && (
          <div
            style={{
              fontFamily: mono,
              fontSize: 12,
              fontWeight: 800,
              color: T.primary,
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              marginBottom: 16,
            }}
          >
            {eyebrow}
          </div>
        )}
        <h1
          style={{
            fontFamily: serif,
            fontSize: 84,
            lineHeight: 0.9,
            letterSpacing: "-0.03em",
            fontWeight: 400,
            color: T.ink,
            margin: 0,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontFamily: sans,
              fontSize: 18,
              color: T.ink2,
              lineHeight: 1.5,
              maxWidth: 800,
              margin: "24px 0 0",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>

      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {children ? (
          <div>{children}</div>
        ) : (
          <div
            style={{
              padding: "100px 32px",
              border: `1px dashed ${T.borderStrong}`,
              borderRadius: 20,
              background: T.surface,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              color: T.muted,
            }}
          >
            <div
              style={{
                fontFamily: mono,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
              }}
            >
              Coming soon
            </div>
            <div style={{ fontFamily: sans, fontSize: 13, color: T.muted2 }}>
              This page is intentionally blank during the redesign.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
