import { useEffect, useState } from "react";

// Official transparent Eagle sport logo (frameless — zero white square or dark
// box background) so the crest breaks cleanly over the card frame. Falls back
// to a crisp monogram medallion only if an image somehow fails to load.
export default function TeamCrest({
  logo = "",
  color = "",
  ink = "",
  label = "BW",
  sport = "baseball",
  accent = "#b4841d",
  size = "front",
  frameless = true,
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);

  const showLogo = Boolean(logo) && !failed;
  const bg = color || "#12161f";
  const fg = ink || "#f8f4e8";
  const fontSize = size === "back" ? "2.6cqw" : "4.2cqw";

  if (showLogo && frameless) {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <img
          src={logo}
          alt={sport === "basketball" ? "Big Walnut Basketball logo" : "Big Walnut Baseball logo"}
          crossOrigin="anonymous"
          decoding="sync"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
          style={
            size === "front"
              ? { filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.55))" }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-full"
      style={{
        background: bg,
        border: `2.5px solid ${accent}`,
      }}
    >
      {showLogo ? (
        <img
          src={logo}
          alt="Team logo"
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
          style={{
            position: "absolute",
            top: "10%",
            left: "10%",
            width: "80%",
            height: "80%",
            objectFit: "contain",
          }}
        />
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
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
