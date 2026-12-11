import { useEffect, useState } from "react";

// The team's crest in a round medallion. With no logo uploaded (or if the logo
// fails to load) it prints the team's initials, so every card looks finished.
// Plain colours and borders only: html2canvas exports it exactly as shown.
export default function TeamCrest({ logo = "", color = "", ink = "", label = "BW", accent = "#b4841d" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);

  const showLogo = Boolean(logo) && !failed;

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-full"
      style={{ background: color || "#0b0b0c", border: `2px solid ${accent}` }}
    >
      <div
        className="absolute rounded-full"
        style={{ top: "7%", left: "7%", right: "7%", bottom: "7%", border: `1px solid ${accent}`, opacity: 0.75 }}
      />
      {showLogo ? (
        <img
          src={logo}
          alt="Team logo"
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
          style={{ position: "absolute", top: "16%", left: "16%", width: "68%", height: "68%", objectFit: "contain" }}
        />
      ) : (
        <span
          className="absolute inset-0 flex items-center justify-center"
          style={{
            color: ink || accent,
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: "3.6cqw",
            letterSpacing: "0.04em",
            lineHeight: 1,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
