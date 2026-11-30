// Trading card art direction. Each style is a palette plus the type voice printed
// on the card; the card front always uses a photo already in the club archive.
export const CARD_STYLES = {
  baseball: {
    label: "Baseball",
    note: "Navy and gold, crest forward",
    eyebrow: "Big Walnut Baseball",
    surface: "linear-gradient(160deg, #0d1f3a 0%, #07101f 55%, #04080f 100%)",
    ink: "#f7f2e6",
    muted: "rgba(247, 242, 230, 0.62)",
    accent: "#c2932f",
    rule: "rgba(194, 147, 47, 0.45)",
  },
  basketball: {
    label: "Basketball",
    note: "Cardinal and gold, court lit",
    eyebrow: "BW Basketball",
    surface: "linear-gradient(160deg, #4a0f18 0%, #22070c 55%, #0a0405 100%)",
    ink: "#fdf6e9",
    muted: "rgba(253, 246, 233, 0.62)",
    accent: "#e0a92b",
    rule: "rgba(224, 169, 43, 0.45)",
  },
  vintage: {
    label: "Vintage",
    note: "Aged paper, letterpress",
    eyebrow: "Est. Big Walnut",
    surface: "linear-gradient(160deg, #efe4cd 0%, #e2d3b6 60%, #d5c3a1 100%)",
    ink: "#241c10",
    muted: "rgba(36, 28, 16, 0.6)",
    accent: "#8c5a1e",
    rule: "rgba(140, 90, 30, 0.35)",
  },
  elite: {
    label: "Modern elite",
    note: "Matte black, hairline gold",
    eyebrow: "Club Series",
    surface: "linear-gradient(160deg, #16161a 0%, #0b0b0d 100%)",
    ink: "#f4f1ea",
    muted: "rgba(244, 241, 234, 0.55)",
    accent: "#b4841d",
    rule: "rgba(180, 132, 29, 0.4)",
  },
  championship: {
    label: "Championship",
    note: "Deep cardinal, banner gold",
    eyebrow: "Championship Edition",
    surface: "linear-gradient(160deg, #5a1119 0%, #2a080d 100%)",
    ink: "#fdf3e2",
    muted: "rgba(253, 243, 226, 0.6)",
    accent: "#d9a441",
    rule: "rgba(217, 164, 65, 0.5)",
  },
  alumni: {
    label: "Alumni",
    note: "Charcoal and silver, forever",
    eyebrow: "Alumni Edition",
    surface: "linear-gradient(160deg, #2c2f33 0%, #14161a 100%)",
    ink: "#eef0f2",
    muted: "rgba(238, 240, 242, 0.58)",
    accent: "#b9c2ca",
    rule: "rgba(185, 194, 202, 0.4)",
  },
};

export const CARD_STYLE_LIST = Object.entries(CARD_STYLES).map(([key, value]) => ({
  key,
  ...value,
}));

export const styleFor = (key) => CARD_STYLES[key] || CARD_STYLES.baseball;

// Baseball and basketball cards follow the player's sport unless another style is chosen.
export const defaultStyleFor = (sportKey) =>
  sportKey === "basketball" ? "basketball" : "baseball";