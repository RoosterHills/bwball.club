// Card template architecture.
//
// Every theme is data: a palette plus a coordinate map for the zones printed on
// the front (photo, name, team, four stat slots, badges, jersey number, QR).
// Coordinates are percentages of the card, so one renderer prints every theme at
// any size, from a phone thumbnail to a print file. A new theme is a new row
// here, never a new component.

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
];

export const cardTypeFor = (key) =>
  CARD_TYPES.find((type) => type.key === key) || CARD_TYPES[0];

export const CARD_BADGES = [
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

const zones = (overrides = {}) => ({
  photo: { x: 0, y: 0, w: 100, h: 62 },
  eyebrow: { x: 5, y: 3, w: 68, h: 4 },
  number: { x: 84, y: 2, w: 11, h: 6 },
  badges: { x: 5, y: 55, w: 62, h: 4 },
  name: { x: 5, y: 64, w: 90, h: 7 },
  team: { x: 5, y: 71, w: 70, h: 4 },
  stats: { x: 5, y: 77, w: 70, h: 12 },
  qr: { x: 83, y: 82, w: 11, h: 8.25 },
  edition: { x: 5, y: 92, w: 70, h: 4 },
  ...overrides,
});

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
    layout: zones(),
  },
  classic_baseball: {
    label: "Classic baseball",
    note: "Navy, gold, letterpress",
    eyebrow: "BIG WALNUT BASEBALL",
    surface: "linear-gradient(160deg, #0d1f3a 0%, #07101f 55%, #04080f 100%)",
    ink: "#f7f2e6",
    muted: "rgba(247, 242, 230, 0.62)",
    accent: "#c2932f",
    rule: "rgba(194, 147, 47, 0.45)",
    photoBase: "#08131f",
    layout: zones({ photo: { x: 0, y: 0, w: 100, h: 64 }, name: { x: 5, y: 66, w: 90, h: 7 }, team: { x: 5, y: 73, w: 70, h: 4 }, stats: { x: 5, y: 78, w: 70, h: 12 } }),
  },
  modern_baseball: {
    label: "Modern baseball",
    note: "Matte black, hairline gold",
    eyebrow: "CLUB SERIES",
    surface: "linear-gradient(160deg, #1c1c21 0%, #09090b 100%)",
    ink: "#f4f1ea",
    muted: "rgba(244, 241, 234, 0.55)",
    accent: "#b4841d",
    rule: "rgba(180, 132, 29, 0.4)",
    photoBase: "#0d0d10",
    layout: zones({ photo: { x: 0, y: 0, w: 100, h: 58 }, badges: { x: 5, y: 51, w: 62, h: 4 } }),
  },
  recruiting_showcase: {
    label: "Recruiting showcase",
    note: "Clean white, numbers first",
    eyebrow: "RECRUITING PROFILE",
    surface: "linear-gradient(160deg, #ffffff 0%, #f2efe8 100%)",
    ink: "#141414",
    muted: "rgba(20, 20, 20, 0.58)",
    accent: "#b4841d",
    rule: "rgba(20, 20, 20, 0.16)",
    photoBase: "#e6e1d6",
    layout: zones({ photo: { x: 0, y: 0, w: 100, h: 56 }, eyebrow: { x: 5, y: 3, w: 68, h: 4 }, name: { x: 5, y: 58, w: 90, h: 7 }, team: { x: 5, y: 65, w: 70, h: 4 }, stats: { x: 5, y: 71, w: 70, h: 16 } }),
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
    layout: zones({ photo: { x: 0, y: 0, w: 100, h: 60 }, badges: { x: 5, y: 53, w: 62, h: 4 } }),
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
    layout: zones({ photo: { x: 0, y: 0, w: 100, h: 54 }, name: { x: 5, y: 57, w: 90, h: 8 }, team: { x: 5, y: 65, w: 70, h: 4 }, stats: { x: 5, y: 71, w: 70, h: 16 }, badges: { x: 5, y: 47, w: 62, h: 4 } }),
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

export const CROPS = {
  headshot: { label: "Headshot", note: "Face and shoulders", transform: "scale(1.55) translateY(7%)" },
  action: { label: "Action", note: "Player mid-play", transform: "scale(1.12) translateY(2%)" },
  full: { label: "Full body", note: "Head to toe", transform: "scale(1)" },
};

export const cropStyle = (key) => (CROPS[key] || CROPS.action).transform;