import { useSiteData } from "@/hooks/useSiteData";
import { brandFor, brandLogo, brandPrimary, usesLightText } from "@/lib/brand";
import { detectSport } from "@/lib/cardTemplates";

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

// Resolves the crest for a card in strict priority order:
//   1. Saved card snapshot (card.team_logo)
//   2. TeamBrand.logo
//   3. Organization.logo
//   4. Clean sport emblem + monogram fallback
export function crestFor(card = {}, site = {}) {
  const team = (site.teams || []).find((item) => item.id === card.team) || null;
  const brand = brandFor(team, site.brands || []);
  const orgLogo = site.organization?.logo || "";
  const logo = card.team_logo || brandLogo(brand) || orgLogo || "";
  const color = card.team_color || (brand ? brandPrimary(brand) : "");
  const ink = color ? (usesLightText({ primary_color: color }) ? "#ffffff" : "#12161c") : "";
  const label = monogramFor(card.team_name || team?.name || site.organization?.name || "BW");
  const sport = detectSport(card);
  return { logo, color, ink, label, sport };
}

export function useTeamCrest(card = {}) {
  const site = useSiteData();
  return crestFor(card, site);
}
