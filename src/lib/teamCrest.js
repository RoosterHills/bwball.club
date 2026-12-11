import { useSiteData } from "@/hooks/useSiteData";
import { brandFor, brandPrimary, usesLightText } from "@/lib/brand";
import { detectSport } from "@/lib/cardTemplates";
import baseballLogo from "@/assets/card-assets/baseball-logo.png";
import basketballLogo from "@/assets/card-assets/basketball-logo.png";

// Official transparent sport logos bundled directly with the app so ALL
// baseball cards show the Eagles baseball crest and ALL basketball cards show
// the dribbling Eagle basketball logo with zero white box background.
export const officialSportLogo = (sport) =>
  sport === "basketball" ? basketballLogo : baseballLogo;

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

export function crestFor(card = {}, site = {}) {
  const team = (site.teams || []).find((item) => item.id === card.team) || null;
  const brand = brandFor(team, site.brands || []);
  const sport = detectSport(card);
  const logo = officialSportLogo(sport);
  const color = card.team_color || (brand ? brandPrimary(brand) : "");
  const ink = color ? (usesLightText({ primary_color: color }) ? "#ffffff" : "#12161c") : "";
  const label = monogramFor(card.team_name || team?.name || site.organization?.name || "BW");
  return { logo, color, ink, label, sport, frameless: true };
}

export function useTeamCrest(card = {}) {
  const site = useSiteData();
  return crestFor(card, site);
}
