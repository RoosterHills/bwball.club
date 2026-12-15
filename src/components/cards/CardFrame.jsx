import { useId } from "react";

// Authentic Topps Flagship Portrait Front frame on the 750 × 1050 (5:7) canvas.
// Uses only clean SVG gradients, paths, strokes, and polygons (no <filter>
// primitives or blend modes) so html2canvas exports match the screen 1:1.

const STAR_PATH =
  "M0,-10 L2.6,-3.2 L9.8,-3.2 L4,1.2 L6.2,8.4 L0,4 L-6.2,8.4 L-4,1.2 L-9.8,-3.2 L-2.6,-3.2 Z";

const FRAME_STYLES = {
  bw_signature: (accent, teamColor) => ({
    borderGrad: [["0%", "#faf8f3"], ["50%", "#ece7da"], ["100%", "#faf8f3"]],
    trim: teamColor || "#141418",
    foil: [["0%", "#fae39e"], ["50%", accent], ["100%", "#8a6212"]],
    tabFill: ["#141418", "#0b0b0e"],
    plateFill: ["#141418", "#0a0a0d"],
    shieldFill: ["#16161b", "#09090c"],
    accentBar: accent,
  }),
  classic_baseball: (accent, teamColor) => ({
    borderGrad: [["0%", "#f5eedc"], ["50%", "#ebe1c7"], ["100%", "#f5eedc"]],
    trim: teamColor || "#0f2547",
    foil: [["0%", "#f6de9c"], ["50%", accent], ["100%", "#8e6616"]],
    tabFill: ["#122a50", "#091830"],
    plateFill: ["#122a50", "#091830"],
    shieldFill: ["#122a50", "#091830"],
    accentBar: accent,
  }),
  modern_baseball: (accent, teamColor) => ({
    borderGrad: [["0%", "#f4f5f8"], ["35%", "#cfd4de"], ["65%", "#ffffff"], ["100%", "#b8becb"]],
    trim: teamColor || "#181a22",
    foil: [["0%", "#ffffff"], ["45%", "#adb3c0"], ["75%", accent], ["100%", "#f0f2f6"]],
    tabFill: ["#191b23", "#0c0d12"],
    plateFill: ["#1b1d26", "#0b0c10"],
    shieldFill: ["#1b1d26", "#0b0c10"],
    accentBar: accent,
    shards: true,
  }),
  recruiting_showcase: (accent, teamColor) => ({
    borderGrad: [["0%", "#ffffff"], ["100%", "#f5f3ee"]],
    trim: teamColor || "#18181b",
    foil: [["0%", accent], ["50%", "#e3ba59"], ["100%", accent]],
    tabFill: ["#18181b", "#0c0c0e"],
    plateFill: ["#18181b", "#0e0e11"],
    shieldFill: ["#18181b", "#0e0e11"],
    accentBar: accent,
  }),
  all_star: (accent, teamColor) => ({
    borderGrad: [["0%", "#faf8f2"], ["50%", "#ede8d8"], ["100%", "#faf8f2"]],
    trim: teamColor || "#0e3822",
    foil: [["0%", "#fff0b3"], ["50%", accent], ["100%", "#8c6414"]],
    tabFill: ["#0e3822", "#071f12"],
    plateFill: ["#0e3822", "#071f12"],
    shieldFill: ["#0e3822", "#071f12"],
    accentBar: accent,
    stars: true,
  }),
  record_holder: (accent, teamColor) => ({
    borderGrad: [["0%", "#f7ebd0"], ["50%", "#e8d29e"], ["100%", "#f7ebd0"]],
    trim: teamColor || "#58131d",
    foil: [["0%", "#fff0b8"], ["50%", accent], ["100%", "#8a5f14"]],
    tabFill: ["#58131d", "#2c080e"],
    plateFill: ["#58131d", "#2c080e"],
    shieldFill: ["#58131d", "#2c080e"],
    accentBar: accent,
  }),
};

const Stops = ({ list }) =>
  list.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);

export default function CardFrame({
  themeKey = "bw_signature",
  accent = "#b4841d",
  teamColor = "",
  hasFrontStats = false,
}) {
  const id = `cf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const style = (FRAME_STYLES[themeKey] || FRAME_STYLES.bw_signature)(accent, teamColor);

  // Bottom nameplate sits fully inside the inner foil trim (x=32..718) with a
  // slight left slant for authentic Topps geometry. When 3 front stats are on,
  // lift the plate slightly so the stats band can tuck into the dark bar.
  const shift = hasFrontStats ? -18 : 0;
  const plateTop = 860 + shift;
  const plateBot = 944 + shift;
  const barTop = plateBot;
  const barBot = 990 + shift;
  // Soft left inset matching the safe crest margin (~42px / 5.6%)
  const plateLeftTop = 42;
  const plateLeftBot = 36;
  const barLeftTop = 36;
  const barLeftBot = 32;
  const plateRight = 718;
  const barRight = 718;

  return (
    <svg
      viewBox="0 0 750 1050"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 3 }}
    >
      <defs>
        <linearGradient id={`${id}-border`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stops list={style.borderGrad} />
        </linearGradient>
        <linearGradient id={`${id}-foil`} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stops list={style.foil} />
        </linearGradient>
        <linearGradient id={`${id}-tab`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={style.tabFill[0]} />
          <stop offset="100%" stopColor={style.tabFill[1]} />
        </linearGradient>
        <linearGradient id={`${id}-plate`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={style.plateFill[0]} />
          <stop offset="100%" stopColor={style.plateFill[1]} />
        </linearGradient>
        <linearGradient id={`${id}-shield`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={style.shieldFill[0]} />
          <stop offset="100%" stopColor={style.shieldFill[1]} />
        </linearGradient>
      </defs>

      {/* Crisp 26px outer collector border using four solid strips so the photo stays ~92% full-bleed */}
      <rect x="0" y="0" width="750" height="26" fill={`url(#${id}-border)`} />
      <rect x="0" y="1024" width="750" height="26" fill={`url(#${id}-border)`} />
      <rect x="0" y="0" width="26" height="1050" fill={`url(#${id}-border)`} />
      <rect x="724" y="0" width="26" height="1050" fill={`url(#${id}-border)`} />

      {/* Outer hairline + inner team-color & metallic foil trim */}
      <rect x="1" y="1" width="748" height="1048" fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth="2" />
      <rect x="26" y="26" width="698" height="998" fill="none" stroke={style.trim} strokeWidth="5" />
      <rect x="31" y="31" width="688" height="988" fill="none" stroke={`url(#${id}-foil)`} strokeWidth="2" />

      {/* Chrome/Prizm refractor corner shards */}
      {style.shards ? (
        <>
          <polygon points="26,26 120,26 26,120" fill={`url(#${id}-foil)`} opacity="0.22" />
          <polygon points="724,26 630,26 724,120" fill={`url(#${id}-foil)`} opacity="0.22" />
        </>
      ) : null}

      {/* Top-Left integrated notched geometric team/club header tab */}
      <polygon points="22,22 414,22 384,74 22,74" fill={`url(#${id}-tab)`} />
      <polyline points="22,74 384,74 414,22" fill="none" stroke={`url(#${id}-foil)`} strokeWidth="3.5" />

      {/* Top-Right foil stamp & jersey shield corner piece */}
      <polygon
        points="596,22 728,22 728,118 662,138 596,118"
        fill={`url(#${id}-shield)`}
        stroke={`url(#${id}-foil)`}
        strokeWidth="3"
      />
      <line x1="604" y1="54" x2="720" y2="54" stroke={`url(#${id}-foil)`} strokeOpacity="0.55" strokeWidth="1.5" />

      {/* Bottom nameplate ribbon + accent bar — fully inside the foil trim */}
      <polygon
        points={`${plateLeftTop},${plateTop} ${plateRight},${plateTop} ${plateRight},${plateBot} ${plateLeftBot},${plateBot}`}
        fill={`url(#${id}-plate)`}
      />
      <polygon
        points={`${plateLeftTop},${plateTop} ${plateRight},${plateTop} ${plateRight},${plateTop + 5} ${plateLeftTop + 1},${plateTop + 5}`}
        fill={`url(#${id}-foil)`}
      />
      <polygon
        points={`${barLeftTop},${barTop} ${barRight},${barTop} ${barRight},${barBot} ${barLeftBot},${barBot}`}
        fill={style.accentBar}
      />
      <line x1={barLeftBot} y1={barBot} x2={barRight} y2={barBot} stroke="rgba(0,0,0,0.35)" strokeWidth="2" />

      {/* Optional All-Star corner stars — sit below the nameplate, inside the border */}
      {style.stars ? (
        <>
          <g transform="translate(700, 1008)" fill={accent}><path d={STAR_PATH} /></g>
          <g transform="translate(670, 1008) scale(0.75)" fill={accent}><path d={STAR_PATH} /></g>
        </>
      ) : null}
    </svg>
  );
}
