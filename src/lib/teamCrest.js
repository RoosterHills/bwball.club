import { useSiteData } from "@/hooks/useSiteData";
import { brandFor, brandLogo, brandPrimary, usesLightText } from "@/lib/brand";

// Initials for a team with no logo: "Big Walnut Eagles 16U" -> "BW".
// Age tags such as 16U are skipped, and a one-word name uses its first two letters.
export const monogramFor = (name = "") => {
  const words = String(name)
    .replace(/\b\d+\s*U\b/gi, "")
    .split(/\s+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ""))
    .filter(Boolean);
  if (!words.length) return "BW";
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
};

// Resolves the crest for a card: a logo snapshot saved on the card, else the
// team's brand logo, else a monogram. The colour follows the same order.
export function crestFor(card = {}, site = {}) {
  const team = (site.teams || []).find((item) => item.id === card.team) || null;
  const brand = brandFor(team, site.brands || []);
  const logo = card.team_logo || brandLogo(brand);
  const color = card.team_color || (brand ? brandPrimary(brand) : "");
  const ink = color ? (usesLightText({ primary_color: color }) ? "#ffffff" : "#12161c") : "";
  const label = monogramFor(card.team_name || team?.name || "");
  return { logo, color, ink, label };
}

export function useTeamCrest(card = {}) {
  const site = useSiteData();
  return crestFor(card, site);
}
