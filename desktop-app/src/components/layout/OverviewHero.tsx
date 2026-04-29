import { T, serif, sans, mono } from "../../lib/tokens";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
};

export default function OverviewHero({ eyebrow, title, subtitle }: Props) {
  return (
    <div style={{ marginBottom: 32 }}>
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
            fontSize: 15,
            color: T.ink2,
            lineHeight: 1.6,
            maxWidth: 620,
            margin: "12px 0 0",
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
