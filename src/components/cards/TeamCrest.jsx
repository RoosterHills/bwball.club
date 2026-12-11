import { useEffect, useState } from "react";

// Team / club crest badge. Priority: TeamBrand.logo -> Organization.logo ->
// clean sport emblem + monogram fallback. Uses plain SVG & CSS (no filters) so
// html2canvas exports match the screen 1:1.
export default function TeamCrest({
  logo = "",
  color = "",
  ink = "",
  label = "BW",
  sport = "baseball",
  accent = "#b4841d",
  size = "front",
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);

  const showLogo = Boolean(logo) && !failed;
  const bg = color || "#12161f";
  const fg = ink || "#f8f4e8";
  const fontSize = size === "back" ? "2.6cqw" : "4.2cqw";

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-full"
      style={{
        background: bg,
        border: `2.5px solid ${accent}`,
        boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
      }}
    >
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          top: "6%",
          left: "6%",
          right: "6%",
          bottom: "6%",
          border: `1px solid ${accent}`,
          opacity: 0.7,
        }}
      />
      {showLogo ? (
        <img
          src={logo}
          alt="Team logo"
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
          style={{
            position: "absolute",
            top: "13%",
            left: "13%",
            width: "74%",
            height: "74%",
            objectFit: "contain",
          }}
        />
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          {/* Subtle sport stitch/seam watermark behind the monogram */}
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{ opacity: 0.22 }}
          >
            {sport === "basketball" ? (
              <>
                <line x1="50" y1="8" x2="50" y2="92" stroke={accent} strokeWidth="2.5" />
                <line x1="8" y1="50" x2="92" y2="50" stroke={accent} strokeWidth="2.5" />
                <path d="M22,18 Q44,50 22,82" fill="none" stroke={accent} strokeWidth="2.5" />
                <path d="M78,18 Q56,50 78,82" fill="none" stroke={accent} strokeWidth="2.5" />
              </>
            ) : (
              <>
                <path d="M26,18 Q44,50 26,82" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="5 4" />
                <path d="M74,18 Q56,50 74,82" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="5 4" />
              </>
            )}
          </svg>
          <span
            style={{
              position: "relative",
              color: fg,
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize,
              letterSpacing: "0.05em",
              lineHeight: 1,
            }}
          >
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
