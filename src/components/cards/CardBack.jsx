import { cardTypeFor, sportEyebrow, themeFor, themeKeyFor } from "@/lib/cardTemplates";
import { badgeList } from "@/lib/cardStats";
import {
  careerValues,
  columnsFor,
  filterStatsForCard,
  parseSelected,
  seasonRows,
  slotValues,
} from "@/lib/cardSeasonStats";
import { formatStatLabel, getStatDef } from "@/lib/stats";
import { useTeamCrest } from "@/lib/teamCrest";
import TeamCrest from "./TeamCrest";

const parseObject = (value) => {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

// Authentic Topps-Style Landscape Back (1050 × 750 / 7:5) on warm collector
// cardstock (#f7f4eb) with crisp dark ink and a team-colored outer border.
// All text zones use generous line-height and vertical padding so html2canvas
// never slices descenders or uppercase bottoms.
export default function CardBack({ card = {}, stats = [], className = "" }) {
  const themeKey = themeKeyFor(card.theme || card.style);
  const theme = themeFor(themeKey);
  const accent = card.accent_color || theme.accent;
  const recruiting = parseObject(card.recruiting);
  const badges = badgeList(card.badges);
  const crest = useTeamCrest(card);
  const teamBg = crest.color || "#142033";
  const gradYear = card.grad_year || recruiting.grad || "";
  const typeInfo = cardTypeFor(card.card_type);

  const picked = parseSelected(card.selected_seasons).length;
  const singleSeason = card.card_type === "season" || picked === 1;
  const scopedStats = filterStatsForCard(card, stats);

  const columns = columnsFor(card, scopedStats);
  const keys = columns.map((column) => column.key);
  const rows = scopedStats.length ? seasonRows(scopedStats, keys).slice(-5) : [];
  const career = scopedStats.length ? careerValues(scopedStats, keys) : slotValues(card);
  const hasCareer = !singleSeason && keys.some((key) => career[key]);

  const grid = {
    display: "grid",
    gridTemplateColumns: `2.1fr repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
    columnGap: "1cqw",
    alignItems: "center",
  };

  const bioParts = [
    card.team_name || "Big Walnut Ball Club",
    card.positions,
    gradYear ? `Class of ${gradYear}` : "",
    recruiting.bats || recruiting.throws
      ? `B/T ${[recruiting.bats, recruiting.throws].filter(Boolean).join("/")}`
      : "",
  ].filter(Boolean);

  const seriesYear =
    String(card.season || card.edition || "").match(/20\d{2}/)?.[0] ||
    String(new Date().getFullYear());

  const defaultFact = card.honors
    ? `${card.player_name || "This athlete"} earned ${card.honors} while representing ${card.team_name || "Big Walnut Ball Club"}.`
    : `${card.player_name || "This athlete"} competes with pride for ${card.team_name || "Big Walnut Ball Club"} — preserved forever in the BWBall.club community archive.`;

  const factText = card.back_fact?.trim() || defaultFact;

  return (
    <div
      className={`relative aspect-[7/5] overflow-hidden ${className}`}
      style={{
        containerType: "inline-size",
        background: "#f7f4eb",
        color: "#17171a",
        border: `10px solid ${teamBg}`,
      }}
    >
      {/* Crisp inner cardstock rule */}
      <div
        className="pointer-events-none absolute"
        style={{ inset: "1.2%", border: `1.5px solid ${accent}` }}
      />

      <div className="relative z-10 flex h-full flex-col px-[3.6%] py-[3.2%]">
        {/* Top Header Strip: Card # box | Metallic Name Ribbon + Bio | Team Logo Panel */}
        <div className="flex items-stretch gap-[2%]">
          {/* Top-Left: Bold Card # + Series/Year box */}
          <div
            className="flex shrink-0 flex-col items-center justify-center px-[1.5%] py-[1%] text-center"
            style={{
              width: "14%",
              background: "#17171a",
              color: "#f7f4eb",
              border: `1.5px solid ${accent}`,
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "4.3cqw",
                fontWeight: 800,
                lineHeight: 1.15,
                color: accent,
              }}
            >
              {card.jersey_number ? `#${card.jersey_number}` : "BW"}
            </span>
            <span
              className="mt-[0.25cqw] whitespace-nowrap"
              style={{ fontSize: "1.25cqw", letterSpacing: "0.13em", fontWeight: 700, lineHeight: 1.3, opacity: 0.88 }}
            >
              {seriesYear} SERIES
            </span>
          </div>

          {/* Center: Metallic gradient Name Ribbon + Team / Position / Class Year bio strip */}
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div
              className="flex items-center justify-between px-[2.4%] py-[0.8cqw]"
              style={{
                background: "linear-gradient(90deg, #e7e2d5 0%, #ffffff 48%, #dfd8c8 100%)",
                borderTop: `2px solid ${teamBg}`,
                borderBottom: `2px solid ${accent}`,
              }}
            >
              <span
                className="whitespace-nowrap"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "4.1cqw",
                  fontWeight: 800,
                  lineHeight: 1.2,
                  textTransform: "uppercase",
                  color: "#111216",
                }}
              >
                {card.player_name || "Player"}
              </span>
              <span
                className="ml-2 shrink-0 whitespace-nowrap"
                style={{
                  fontSize: "1.38cqw",
                  fontWeight: 700,
                  letterSpacing: "0.13em",
                  lineHeight: 1.3,
                  textTransform: "uppercase",
                  color: teamBg,
                }}
              >
                {sportEyebrow(theme, card)}
              </span>
            </div>

            <div className="mt-[0.7cqw] flex flex-wrap items-center justify-between gap-1 px-[0.6%]">
              <span
                style={{
                  fontSize: "1.6cqw",
                  fontWeight: 700,
                  letterSpacing: "0.09em",
                  lineHeight: 1.35,
                  textTransform: "uppercase",
                  color: "#3a3a42",
                }}
              >
                {bioParts.join("  •  ")}
              </span>
              {card.headline?.trim() ? (
                <span
                  style={{
                    fontSize: "1.5cqw",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    lineHeight: 1.35,
                    color: teamBg,
                  }}
                >
                  {card.headline.trim()}
                </span>
              ) : null}
            </div>
          </div>

          {/* Top-Right: Team/Club Logo inside a team-colored accent panel */}
          <div
            className="flex shrink-0 items-center justify-center p-[1%]"
            style={{
              width: "12.5%",
              background: teamBg,
              border: `1.5px solid ${accent}`,
            }}
          >
            <div style={{ width: "92%", aspectRatio: "1 / 1" }}>
              <TeamCrest
                logo={crest.logo}
                color={crest.color}
                ink={crest.ink}
                label={crest.label}
                sport={crest.sport}
                accent={accent}
                size="back"
                frameless={crest.frameless}
              />
            </div>
          </div>
        </div>

        {/* Full-Width Stat Table */}
        <div className="mt-[2.2%]" style={{ border: "1px solid rgba(23,23,26,0.22)" }}>
          {/* Bold team-color column header bar */}
          <div
            className="px-[2%] py-[0.8cqw]"
            style={{ ...grid, background: teamBg, color: "#ffffff" }}
          >
            <span style={{ fontSize: "1.45cqw", fontWeight: 700, letterSpacing: "0.14em", lineHeight: 1.35 }}>
              SEASON &amp; CLUB
            </span>
            {columns.map((column) => (
              <span
                key={column.key}
                className="text-center"
                style={{ fontSize: "1.45cqw", fontWeight: 700, letterSpacing: "0.12em", lineHeight: 1.35 }}
              >
                {formatStatLabel(column.key, "short")}
              </span>
            ))}
          </div>

          {/* Alternating light rows */}
          {columns.length && rows.length ? (
            rows.map((row, idx) => (
              <div
                key={row.id}
                className="px-[2%] py-[0.65cqw]"
                style={{
                  ...grid,
                  background: idx % 2 === 0 ? "#ffffff" : "#efeae0",
                  borderTop: "1px solid rgba(23,23,26,0.08)",
                }}
              >
                <span style={{ fontSize: "1.7cqw", fontWeight: 600, lineHeight: 1.35, color: "#1d1e24" }}>
                  {[row.season || row.year, row.team_name].filter(Boolean).join(" · ") || "Season"}
                </span>
                {columns.map((column) => (
                  <span
                    key={column.key}
                    className="text-center"
                    style={{ fontFamily: "var(--font-mono)", fontSize: "1.8cqw", fontWeight: 600, lineHeight: 1.35 }}
                  >
                    {row.values[column.key] || "—"}
                  </span>
                ))}
              </div>
            ))
          ) : (
            <div className="bg-white px-[2%] py-[1.2cqw] text-center">
              <span style={{ fontSize: "1.6cqw", lineHeight: 1.4, color: "#5c5c66" }}>
                Season statistics print here once numbers are imported into the Stats Vault.
              </span>
            </div>
          )}

          {/* Solid dark CAREER / SELECTED TOTALS summary bar */}
          {columns.length && (hasCareer || singleSeason) ? (
            <div
              className="px-[2%] py-[0.8cqw]"
              style={{ ...grid, background: "#17171a", color: "#f7f4eb" }}
            >
              <span style={{ fontSize: "1.5cqw", fontWeight: 800, letterSpacing: "0.14em", lineHeight: 1.35, color: accent }}>
                {singleSeason ? "SEASON TOTALS" : picked ? `SELECTED TOTALS (${picked})` : "CAREER TOTALS"}
              </span>
              {columns.map((column) => (
                <span
                  key={column.key}
                  className="text-center"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "1.85cqw",
                    fontWeight: 800,
                    lineHeight: 1.35,
                    color: "#ffffff",
                  }}
                >
                  {singleSeason ? rows[0]?.values[column.key] || career[column.key] || "—" : career[column.key] || "—"}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {columns.length ? (
          <p
            className="mt-[0.7%] px-[2%] text-center"
            style={{
              fontSize: "1.15cqw",
              fontWeight: 600,
              letterSpacing: "0.04em",
              lineHeight: 1.35,
              color: "#5c5c66",
            }}
          >
            {columns
              .map((column) => {
                const def = getStatDef(column.key);
                return `${def.code || def.shortLabel} ${def.friendlyLabel}`;
              })
              .join(" · ")}
          </p>
        ) : null}

        {/* Human-Written Player Highlight / Fact Box */}
        <div className="mt-[1.8%] flex flex-1 flex-col items-center justify-center px-[3.5%] text-center">
          <p
            style={{
              fontSize: "1.85cqw",
              lineHeight: 1.45,
              color: "#22232a",
              fontStyle: "italic",
            }}
          >
            {factText}
          </p>
          {badges.length ? (
            <div className="mt-[1cqw] flex flex-wrap justify-center gap-[0.9cqw]">
              {badges.map((badge) => (
                <span
                  key={badge}
                  style={{
                    background: "#ece6d6",
                    border: `1px solid ${accent}`,
                    color: "#17171a",
                    fontSize: "1.3cqw",
                    fontWeight: 700,
                    lineHeight: 1.35,
                    padding: "0.25cqw 0.9cqw",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  {badge}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Crisp BWBALL.CLUB archive footer + optional compact QR code */}
        <div
          className="mt-auto flex items-center justify-between pt-[1.1cqw]"
          style={{ borderTop: "1px solid rgba(23,23,26,0.18)" }}
        >
          <div className="flex items-center gap-[1.8cqw]">
            <span style={{ fontSize: "1.45cqw", fontWeight: 800, letterSpacing: "0.16em", lineHeight: 1.35, color: teamBg }}>
              BWBALL.CLUB
            </span>
            <span style={{ fontSize: "1.35cqw", fontWeight: 600, letterSpacing: "0.12em", lineHeight: 1.35, color: "#5c5c66", textTransform: "uppercase" }}>
              {card.edition || typeInfo.edition} · COMMUNITY ARCHIVE
            </span>
          </div>

          {card.qr_data ? (
            <div className="flex items-center gap-[1cqw]">
              <span style={{ fontSize: "1.2cqw", letterSpacing: "0.12em", lineHeight: 1.35, color: "#5c5c66", fontWeight: 700 }}>
                SCAN PROFILE
              </span>
              <div className="bg-white p-[0.3cqw]" style={{ width: "5.2cqw", height: "5.2cqw", border: "1px solid rgba(0,0,0,0.18)" }}>
                <img
                  src={card.qr_data}
                  alt="QR code to full player profile"
                  crossOrigin="anonymous"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
