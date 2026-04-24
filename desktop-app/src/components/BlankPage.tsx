import { T, serif, mono, sans } from "../lib/tokens";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
};

export default function BlankPage({ eyebrow, title, subtitle }: Props) {
  return (
    <div style={{ maxWidth: 960 }}>
      {eyebrow && (
        <div
          style={{
            fontFamily: mono,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.24em",
            textTransform: "uppercase",
            color: T.muted,
            marginBottom: 10,
          }}
        >
          {eyebrow}
        </div>
      )}
      <h1
        style={{
          fontFamily: serif,
          fontSize: 56,
          lineHeight: 1,
          letterSpacing: "-0.015em",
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
            fontSize: 15,
            color: T.ink2,
            lineHeight: 1.6,
            maxWidth: 620,
            margin: "16px 0 0",
          }}
        >
          {subtitle}
        </p>
      )}

      <div
        style={{
          marginTop: 40,
          padding: "60px 24px",
          border: `1px dashed ${T.borderStrong}`,
          borderRadius: 16,
          background: T.surface,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          color: T.muted,
        }}
      >
        <div
          style={{
            fontFamily: mono,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          Coming soon
        </div>
        <div style={{ fontFamily: sans, fontSize: 13, color: T.muted2 }}>
          This page is intentionally blank during the redesign.
        </div>
      </div>
    </div>
  );
}
