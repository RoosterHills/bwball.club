// Card template architecture, built on the Nano specification.
//
// Every theme is data: a palette plus a coordinate map, expressed in Nano units
// (750 × 1050) and converted to percentages so one renderer prints every theme
// at any size, from a phone thumbnail to a print file. A new theme is a new row
// here, never a new component, and never a second coordinate system.
import { NANO, boxPct, cropFor, cropTransform, CROPS as NANO_CROPS } from "./nano";

export const APP_ORIGIN = "https://big-walnut-hq.base44.app";

export const CARD_TYPES = [
  { key: "career", label: "Career card", note: "Every season, one story", edition: "Career Edition" },
  { key: "season", label: "Season card", note: "One season in full", edition: "Season Edition" },
  { key: "recruiting", label: "Recruiting card", note: "Built for college coaches", edition: "Recruiting Edition" },
  { key: "milestone", label: "Milestone card", note: "The moment it happened", edition: "Milestone Edition" },
  { key: "record_holder", label: "Record holder", note: "Top of the record book", edition: "Record Holder" },
  { key: "all_star", label: "All-Star card", note: "Selected above the rest", edition: "All-Star Edition" },
  { key: "championship", label: "Championship", note: "Banner season", edition: "Championship Edition" },
  { key: "senior_night", label: "Senior night", note: "The farewell card", edition: "Senior Night" },
  { key: "alumni", label: "Alumni card", note: "Once a Walnut, always family", edition: "Alumni Edition" },
];

export const cardTypeFor = (key) =>
  CARD_TYPES.find((type) => type.key === key) || CARD_TYPES[0];

export const BASEBALL_BADGES = [
  "Team Captain",
  "50 Hits Club",
  "100 Hits Club",
  "200 Hits Club",
  "25 RBI Club",
  "50 RBI Club",
  "25 Steals Club",
  "50 Steals Club",
  "100 Strikeouts Club",
  "10 Home Run Club",
  "500 Outs Club",
  "Record Holder",
  "All Tournament",
  "State Qualifier",
  "Championship Team",
  "All-Star",
];

export const BASKETBALL_BADGES = [
  "Team Captain",
  "100 Points Club",
  "250 Points Club",
  "500 Points Club",
  "50 Assists Club",
  "100 Rebounds Club",
  "3-Point Leader",
  "Defensive MVP",
  "Record Holder",
  "All Tournament",
  "State Qualifier",
  "Championship Team",
  "All-Star",
];

export const CARD_BADGES = [...new Set([...BASEBALL_BADGES, ...BASKETBALL_BADGES])];

export const detectSport = (card = {}) => {
  const raw = [card.sport, card.team_name, card.positions, card.style]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (/basketball|hoops|guard|wing|forward|center|\bpg\b|\bsg\b|\bsf\b|\bpf\b/.test(raw)) {
    return "basketball";
  }
  return "baseball";
};

export const badgesForSport = (sport) =>
  sport === "basketball" ? BASKETBALL_BADGES : BASEBALL_BADGES;

export const sportEyebrow = (theme, card = {}) => {
  const sport = detectSport(card);
  if (theme?.eyebrowBySport?.[sport]) return theme.eyebrowBySport[sport];
  return theme?.eyebrow || "BW BALL CLUB";
};

// Nano boxes in, percentages out.
const zone = (x, y, w, h) => boxPct({ x, y, w, h });

// The team crest sits in the right end of the nameplate band, centred on it.
// Its box is 100 × 100 Nano units, so it stays square on every theme.
const crestZone = (name) => ({
  x: 82.67,
  y: name.y + name.h / 2 - 4.76,
  w: 13.33,
  h: 9.52,
});

// The top of the card is kept open. The eyebrow is a small corner pill, and the
// jersey/position shield sits in the top-right corner, clear of the face.
const zones = (overrides = {}) => {
  const merged = {
    photo: zone(0, 0, 750, 650),
    eyebrow: zone(30, 28, 420, 46),
    number: zone(630, 21, 82, 63),
    shield: zone(606, 14, 126, 112),
    badges: zone(38, 578, 465, 42),
    name: zone(38, 672, 560, 74),
    team: zone(38, 746, 525, 42),
    stats: zone(38, 808, 525, 126),
    qr: zone(623, 861, 82, 87),
    edition: zone(38, 966, 525, 42),
    ...overrides,
  };
  return { ...merged, crest: crestZone(merged.name) };
};

// overlay.front / overlay.back hold the Nano frame PNGs (Z3). While they are
// empty the renderer simply skips that layer, so a theme works with or without
// the artwork. frameBreak is the optional Z5 layer.
export const CARD_THEMES = {
  bw_signature: {
    label: "BW Ball Club signature",
    note: "Black, athletic gold, crest forward",
    eyebrow: "BW BALL CLUB",
    surface: "linear-gradient(160deg, #16161a 0%, #0b0b0d 100%)",
    ink: "#f4f1ea",
    muted: "rgba(244, 241, 234, 0.58)",
    accent: "#b4841d",
    rule: "rgba(180, 132, 29, 0.42)",
    photoBase: "#101014",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones(),
  },
  classic_baseball: {
    label: "Classic vintage",
    note: "Cream border, navy, gold pennant",
    eyebrow: "BIG WALNUT BASEBALL",
    eyebrowBySport: {
      baseball: "BIG WALNUT BASEBALL",
      basketball: "BIG WALNUT BASKETBALL",
    },
    surface: "linear-gradient(160deg, #0d1f3a 0%, #07101f 55%, #04080f 100%)",
    ink: "#f7f2e6",
    muted: "rgba(247, 242, 230, 0.62)",
    accent: "#c2932f",
    rule: "rgba(194, 147, 47, 0.45)",
    photoBase: "#08131f",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones({
      photo: zone(0, 0, 750, 672),
      name: zone(38, 693, 560, 74),
      team: zone(38, 766, 525, 42),
      stats: zone(38, 819, 525, 126),
    }),
  },
  modern_baseball: {
    label: "Chrome / Prizm",
    note: "Matte black, metallic refractor",
    eyebrow: "CLUB SERIES",
    eyebrowBySport: {
      baseball: "BW BASEBALL CHROME",
      basketball: "BW BASKETBALL PRIZM",
    },
    surface: "linear-gradient(160deg, #1c1c21 0%, #09090b 100%)",
    ink: "#f4f1ea",
    muted: "rgba(244, 241, 234, 0.55)",
    accent: "#b4841d",
    rule: "rgba(180, 132, 29, 0.4)",
    photoBase: "#0d0d10",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones({
      photo: zone(0, 0, 750, 609),
      badges: zone(38, 536, 465, 42),
    }),
  },
  recruiting_showcase: {
    label: "Recruiting showcase",
    note: "Clean white, numbers first",
    // The one theme that prints statistics on the front: a recruiting card leads
    // with the numbers a college coach is looking for.
    showStats: true,
    statBand: "rgba(20, 20, 20, 0.05)",
    eyebrow: "RECRUITING PROFILE",
    surface: "linear-gradient(160deg, #ffffff 0%, #f2efe8 100%)",
    ink: "#141414",
    muted: "rgba(20, 20, 20, 0.58)",
    accent: "#b4841d",
    rule: "rgba(20, 20, 20, 0.16)",
    photoBase: "#e6e1d6",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones({
      photo: zone(0, 0, 750, 588),
      name: zone(38, 609, 560, 74),
      team: zone(38, 683, 525, 42),
      stats: zone(38, 746, 525, 168),
    }),
  },
  all_star: {
    label: "All-Star",
    note: "Deep green, star gold",
    eyebrow: "ALL-STAR EDITION",
    surface: "linear-gradient(160deg, #10331f 0%, #06170e 100%)",
    ink: "#f6f1e3",
    muted: "rgba(246, 241, 227, 0.6)",
    accent: "#e0b13c",
    rule: "rgba(224, 177, 60, 0.45)",
    photoBase: "#0a2013",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones({
      photo: zone(0, 0, 750, 630),
      badges: zone(38, 557, 465, 42),
    }),
  },
  record_holder: {
    label: "Record holder",
    note: "Cardinal red, banner gold",
    eyebrow: "RECORD HOLDER",
    surface: "linear-gradient(160deg, #4a1119 0%, #1e070b 100%)",
    ink: "#fdf3e2",
    muted: "rgba(253, 243, 226, 0.6)",
    accent: "#d9a441",
    rule: "rgba(217, 164, 65, 0.5)",
    photoBase: "#2a0a10",
    background: "",
    overlay: { front: "", back: "" },
    frameBreak: "",
    layout: zones({
      photo: zone(0, 0, 750, 567),
      name: zone(38, 599, 560, 84),
      team: zone(38, 683, 525, 42),
      stats: zone(38, 746, 525, 168),
      badges: zone(38, 494, 465, 42),
    }),
  },
};

export const CARD_THEME_LIST = Object.entries(CARD_THEMES).map(([key, value]) => ({
  key,
  ...value,
}));

// Cards made before the theme engine carry a palette key instead.
const LEGACY_THEME = {
  baseball: "classic_baseball",
  basketball: "modern_baseball",
  vintage: "classic_baseball",
  elite: "bw_signature",
  championship: "record_holder",
  alumni: "bw_signature",
};

// The palette key a theme falls back to when written to older card fields.
export const legacyStyleFor = (key) => {
  const match = Object.entries(LEGACY_THEME).find(([, theme]) => theme === key);
  return match ? match[0] : "elite";
};

export const themeFor = (key) =>
  CARD_THEMES[key] || CARD_THEMES[LEGACY_THEME[key]] || CARD_THEMES.bw_signature;

export const layoutFor = (key) => themeFor(key).layout;

// Crop rules come from the Nano safe areas, not from a second set of numbers.
export const CROPS = NANO_CROPS;

export const cropStyle = (key) => cropTransform(key);

export const nanoSummary = NANO;

// Where the jersey / position shield sits on the front, in Nano units.
export const NANO_SHIELD = { x: 606, y: 14, w: 126, h: 112 };

// A saved or legacy theme key always resolves to a real theme, so the frame and
// the layout are always drawn from the same theme.
export const themeKeyFor = (key) => {
  if (CARD_THEMES[key]) return key;
  const mapped = LEGACY_THEME[key];
  return mapped && CARD_THEMES[mapped] ? mapped : "bw_signature";
};

// Photo framing: the crop's own scale and shift, plus the coach's zoom and pan.
// Pan runs from -25 (picture moves up) to 25 (picture moves down).
export const photoTransform = (card = {}) => {
  const crop = cropFor(card.crop);
  const zoom = Math.min(2.2, Math.max(1, Number(card.photo_zoom) || 1));
  const pan = Math.min(25, Math.max(-25, Number(card.photo_offset_y) || 0));
  return `scale(${(crop.scale * zoom).toFixed(3)}) translateY(${crop.shiftY + pan}%)`;
};