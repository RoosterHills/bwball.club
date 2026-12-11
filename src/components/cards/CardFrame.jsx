import { useId } from "react";
import { NANO_SHIELD } from "@/lib/cardTemplates";

// Pure inline SVG sports-card frames on the 750 × 1050 (5:7) Nano canvas.
// Only plain gradients, paths, strokes and polygons are used (no <filter>
// primitives, no blend modes) so html2canvas exports match the screen exactly.
// The top of every card is left open: the player's face is never covered.

const STAR_PATH =
  "M0,-12 L3.1,-3.8 L11.8,-3.8 L4.8,1.5 L7.4,10 L0,4.8 L-7.4,10 L-4.8,1.5 L-11.8,-3.8 L-3.1,-3.8 Z";

const SHIELD_D = (() => {
  const { x, y, w, h } = NANO_SHIELD;
  return `M${x},${y} L${x + w},${y} L${x + w},${y + h * 0.7} L${x + w / 2},${y + h} L${x},${y + h * 0.7} Z`;
})();

// One palette per theme. Accent-dependent colours are resolved at render time.
const PALETTES = {
  bw_signature: (accent) => ({
    outer: [["0%", "#f5db8c"], ["48%", accent], ["100%", "#6e4b0e"]],
    foil: [["0%", "#fff4c9"], ["50%", accent], ["100%", "#8a6212"]],
    band: ["#1d1d24", "#08080b"],
    shield: ["#1d1d24", "#08080b"],
    inset: 12,
    outerWidth: 8,
    radius: 14,
    innerInset: 25,
    innerWidth: 2,
    brackets: "#fae5a5",
  }),
  classic_baseball: (accent) => ({
    outerSolid: "#f3ead8",
    inset: 10,
    outerWidth: 18,
    radius: 0,
    foil: [["0%", "#f3ead8"], ["100%", accent]],
    band: ["#16325e", "#0b1d38"],
    shield: ["#16325e", "#0b1d38"],
    innerInset: 22,
    innerWidth: 3.5,
    innerOpacity: 1,
  }),
  modern_baseball: (accent) => ({
    chamfer: true,
    outer: [["0%", "#f2f3f7"], ["35%", "#868a96"], ["65%", accent], ["100%", "#e4e6ec"]],
    foil: [["0%", "#ffffff"], ["50%", "#9da2ad"], ["100%", "#ffffff"]],
    band: ["#1b1b22", "#050507"],
    shield: ["#1b1b22", "#050507"],
    inset: 12,
    outerWidth: 8,
    innerInset: 30,
    innerWidth: 1.5,
    shards: true,
  }),
  recruiting_showcase: (accent) => ({
    outerSolid: "#18181b",
    outerOpacity: 0.14,
    inset: 12,
    outerWidth: 6,
    radius: 10,
    foil: [["0%", accent], ["100%", accent]],
    band: ["#ffffff", "#efece6"],
    shield: ["#ffffff", "#f3efe6"],
    innerInset: 22,
    innerWidth: 2.5,
    innerRadius: 6,
  }),
  all_star: (accent) => ({
    outer: [["0%", "#fff0b3"], ["50%", accent], ["100%", "#8c6414"]],
    foil: [["0%", "#fff0b3"], ["50%", accent], ["100%", "#8c6414"]],
    band: ["#0f2a1a", "#06170e"],
    shield: ["#0f2a1a", "#06170e"],
    inset: 12,
    outerWidth: 8,
    radius: 14,
    innerInset: 25,
    innerWidth: 2,
    stars: true,
  }),
  record_holder: (accent) => ({
    outer: [["0%", "#fbe39b"], ["50%", accent], ["100%", "#855b14"]],
    foil: [["0%", "#fbe39b"], ["50%", accent], ["100%", "#855b14"]],
    band: ["#3a0e16", "#1e070b"],
    shield: ["#3a0e16", "#1e070b"],
    inset: 12,
    outerWidth: 8,
    radius: 12,
    innerInset: 26,
    innerWidth: 2,
  }),
};

const Stops = ({ list }) =>
  list.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);

// Nano box of the nameplate band, taken from the theme's own name zone so the
// band always sits behind the player's name.
const bandFrom = (layout) => {
  if (!layout?.name) return { y: 672, h: 74 };
  return { y: layout.name.y * 10.5, h: layout.name.h * 10.5 };
};

function Frame({ id, side, accent, band, pal }) {
  const isBack = side === "back";
  const inset = pal.inset ?? 12;
  const outerStroke = pal.outerSolid || `url(#${id}-outer)`;
  const outerWidth = pal.outerWidth ?? 8;

  const outerEl = pal.chamfer ? (
    <polygon
      points="34,12 716,12 738,34 738,1016 716,1038 34,1038 12,1016 12,34"
      fill="none"
      stroke={outerStroke}
      strokeWidth={outerWidth}
    />
  ) : (
    <rect
      x={inset}
      y={inset}
      width={750 - inset * 2}
      height={1050 - inset * 2}
      rx={pal.radius ?? 14}
      fill="none"
      stroke={outerStroke}
      strokeOpacity={pal.outerOpacity ?? 1}
      strokeWidth={outerWidth}
    />
  );

  const innerInset = pal.innerInset ?? 25;
  const innerEl = (
    <rect
      x={innerInset}
      y={innerInset}
      width={750 - innerInset * 2}
      height={1050 - innerInset * 2}
      rx={pal.innerRadius ?? 8}
      fill="none"
      stroke={accent}
      strokeOpacity={pal.innerOpacity ?? 0.5}
      strokeWidth={pal.innerWidth ?? 2}
    />
  );

  // Metallic foil trim, just inside the inner rule.
  const foilInset = innerInset + 7;
  const foilEl = (
    <rect
      x={foilInset}
      y={foilInset}
      width={750 - foilInset * 2}
      height={1050 - foilInset * 2}
      rx={4}
      fill="none"
      stroke={`url(#${id}-foil)`}
      strokeWidth="1.5"
    />
  );

  const brackets = pal.brackets ? (
    <>
      <path d="M12,76 L12,12 L76,12" fill="none" stroke={pal.brackets} strokeWidth="9" />
      <path d="M738,76 L738,12 L674,12" fill="none" stroke={pal.brackets} strokeWidth="9" />
      <path d="M12,974 L12,1038 L76,1038" fill="none" stroke={pal.brackets} strokeWidth="9" />
      <path d="M738,974 L738,1038 L674,1038" fill="none" stroke={pal.brackets} strokeWidth="9" />
    </>
  ) : null;

  // Angled, layered nameplate: an accent slab sits under the dark band.
  let nameplate = null;
  if (!isBack) {
    const top = band.y - 6;
    const bottom = band.y + band.h + 2;
    const body = `0,${top} 750,${top} 750,${bottom - 16} 716,${bottom} 0,${bottom}`;
    const layer = `0,${top + 9} 750,${top + 9} 750,${bottom - 7} 716,${bottom + 9} 0,${bottom + 9}`;
    nameplate = (
      <>
        <polygon points={layer} fill={accent} fillOpacity="0.9" />
        <polygon points={body} fill={`url(#${id}-band)`} />
        <line x1="0" y1={top} x2="750" y2={top} stroke={`url(#${id}-foil)`} strokeWidth="3" />
        <rect x="0" y={top} width="12" height={bottom - top} fill={accent} />
      </>
    );
  }

  // Jersey / position shield, top right. The text is placed by CardFront.
  const shield = !isBack ? (
    <path d={SHIELD_D} fill={`url(#${id}-shield)`} stroke={`url(#${id}-foil)`} strokeWidth="3" />
  ) : null;

  const shards =
    pal.shards && !isBack ? (
      <>
        <polygon points="12,12 130,12 12,130" fill={accent} fillOpacity="0.28" />
        <polygon points="738,12 620,12 738,130" fill={accent} fillOpacity="0.28" />
        <polygon points="12,1038 130,1038 12,920" fill={accent} fillOpacity="0.22" />
        <polygon points="738,1038 620,1038 738,920" fill={accent} fillOpacity="0.22" />
      </>
    ) : null;

  const stars =
    pal.stars && isBack ? (
      <>
        <g transform="translate(46,46)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(704,46)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(46,1004)" fill={accent}><path d={STAR_PATH} /></g>
        <g transform="translate(704,1004)" fill={accent}><path d={STAR_PATH} /></g>
      </>
    ) : pal.stars ? (
      <g transform="translate(702,1002) scale(1.1)" fill={accent}><path d={STAR_PATH} /></g>
    ) : null;

  return (
    <>
      <defs>
        {pal.outer ? (
          <linearGradient id={`${id}-outer`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stops list={pal.outer} />
          </linearGradient>
        ) : null}
        <linearGradient id={`${id}-foil`} x1="0%" y1="0%" x2="100%" y2="0%">
          <Stops list={pal.foil || pal.outer || [["0%", accent]]} />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stops list={[["0%", pal.band[0]], ["100%", pal.band[1]]]} />
        </linearGradient>
        <linearGradient id={`${id}-shield`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stops list={[["0%", pal.shield[0]], ["100%", pal.shield[1]]]} />
        </linearGradient>
      </defs>
      {outerEl}
      {innerEl}
      {foilEl}
      {brackets}
      {shards}
      {nameplate}
      {shield}
      {stars}
    </>
  );
}

export default function CardFrame({ themeKey = "bw_signature", side = "front", accent = "#b4841d", layout = null }) {
  const id = `cf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const palette = (PALETTES[themeKey] || PALETTES.bw_signature)(accent);
  const band = bandFrom(layout);

  return (
    <svg
      viewBox="0 0 750 1050"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ zIndex: 3 }}
    >
      <Frame id={id} side={side} accent={accent} band={band} pal={palette} />
    </svg>
  );
}
