// Where a shared card points. Cards are images first, so every social option
// either posts the file or links back to the athlete's page on the live site.
export const cardLink = (card) => {
  if (card?.qr_target) return card.qr_target;
  if (card?.player) return `${window.location.origin}/players/${card.player}`;
  return window.location.origin;
};

export const cardShareText = (card) =>
  [card?.player_name, card?.edition, "BW Ball Club"].filter(Boolean).join(" · ");

export const cardSlug = (card) =>
  `${String(card?.player_name || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${card?.card_type || "card"}`;

export const openExternal = (url) => window.open(url, "_blank", "noopener,noreferrer");

export const facebookShareUrl = (link) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;

export const xShareUrl = (text, link) =>
  `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;

// A phone can hand the PNG straight to Instagram or any other installed app.
export const canShareFile = (file) => Boolean(file && navigator.canShare?.({ files: [file] }));