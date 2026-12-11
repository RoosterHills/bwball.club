import { Image } from "@/components/ui/image";
import { sportEyebrow, themeFor, themeKeyFor } from "@/lib/cardTemplates";
import { badgeList } from "@/lib/cardStats";
import {
  careerValues,
  columnsFor,
  filterStatsForCard,
  parseSelected,
  seasonRows,
  slotValues,
} from "@/lib/cardSeasonStats";
import { useTeamCrest } from "@/lib/teamCrest";
import CardFrame from "./CardFrame";
import TeamCrest from "./TeamCrest";

const parseList = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const parseObject = (value) => {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

// The back of the card is the athlete's statistical story, laid out the way a
// baseball card has always done it: one row per season, one column per statistic
// the family chose, and the career line underneath. Only the seasons the creator
// selected are printed. Every number is read from the Stats Vault at the moment
// the card is shown, so a corrected statistic corrects every card too.
export default function CardBack({ card = {}, stats = [], className = "" }) {
  const themeKey = themeKeyFor(card.theme || card.style);
  const theme = themeFor(themeKey);
  const accent = card.accent_color || theme.accent;
  const timeline = parseList(card.timeline);
  const recruiting = parseObject(card.recruiting);
  const badges = badgeList(card.badges);
  const crest = useTeamCrest(card);

  const picked = parseSelected(card.selected_seasons).length;
  const singleSeason = card.card_type === "season" || picked === 1;
  const scopedStats = filterStatsForCard(card, stats);

  const columns = columnsFor(card, scopedStats);
  const keys = columns.map((column) => column.key);
  // The printed rows are capped at the latest seven seasons so they stay legible.
  const rows = scopedStats.length ? seasonRows(scopedStats, keys).slice(-7) : [];
  const career = scopedStats.length ? careerValues(scopedStats, keys) : slotValues(card);
  const hasCareer = !singleSeason && keys.some((key) => career[key]);

  const grid = {
    display: "grid",
    gridTemplateColumns: `1.15fr repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
    columnGap: "1.2cqw",
  };

  const recruitingLine =
    card.card_type === "recruiting"
      ? [
          recruiting.height,
          recruiting.weight,
          recruiting.bats || recruiting.throws
            ? [recruiting.bats, recruiting.throws].filter(Boolean).join("/")
            : "",
          recruiting.primary,
          recruiting.grad ? `Class of ${recruiting.grad}` : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

  return (
    <div
      className={`relative aspect-[5/7] overflow-hidden ${className}`}
      style={{
        containerType: "inline-size",
        background: theme.surface,
        color: theme.ink,
        border: `1px solid ${theme.rule}`,
      }}
    >
      <div className="relative z-10 flex h-full flex-col px-[6.5%] py-[5%]">
        <div className="flex items-start justify-between gap-[2%]">
          <div className="flex min-w-0 items-start gap-[3%]">
            <div className="shrink-0" style={{ width: "13%", aspectRatio: "1 / 1" }}>
              <TeamCrest
                logo={crest.logo}
                color={crest.color}
                ink={crest.ink}
                label={crest.label}
                accent={accent}
              />
            </div>
            <div className="min-w-0">
              <p style={{ color: accent, fontSize: "2cqw", letterSpacing: "0.22em" }}>{sportEyebrow(theme, card)}</p>
              <p
                className="truncate"
                style={{ fontFamily: "var(--font-display)", fontSize: "5.6cqw", fontWeight: 700, lineHeight: 1.02 }}
              >
                {card.player_name || "Player"}
              </p>
              <p
                className="truncate"
                style={{ color: theme.muted, fontSize: "2.2cqw", letterSpacing: "0.1em", textTransform: "uppercase" }}
              >
                {[card.team_name, card.positions].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          {card.qr_data ? (
            <div className="shrink-0" style={{ width: "15%" }}>
              <div className="bg-white p-[0.6cqw]">
                <Image
                  src={card.qr_data}
                  alt="QR code to the full player profile"
                  fittingType="fill"
                  className="h-full w-full object-contain"
                />
              </div>
              <p
                className="mt-[0.7cqw] text-center"
                style={{ color: theme.muted, fontSize: "1.45cqw", letterSpacing: "0.1em" }}
              >
                FULL PROFILE
              </p>
            </div>
          ) : null}
        </div>

        <div
          className="mt-[3%] flex-1 overflow-hidden"
          style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "2cqw" }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p style={{ color: accent, fontSize: "1.9cqw", letterSpacing: "0.2em" }}>
              {singleSeason ? "SEASON TIME CAPSULE" : "SEASON BY SEASON"}
            </p>
            <p style={{ color: theme.muted, fontSize: "1.55cqw", letterSpacing: "0.1em" }}>
              {singleSeason ? "LOCKED SEASON" : picked ? `${picked} SEASONS` : "CAREER TOTALS & AVERAGES"}
            </p>
          </div>

          {columns.length ? (
            <>
              <div className="mt-[1.4cqw]" style={grid}>
                <span style={{ color: theme.muted, fontSize: "1.7cqw", letterSpacing: "0.1em" }}>YEAR</span>
                {columns.map((column) => (
                  <span
                    key={column.key}
                    className="truncate text-center"
                    style={{ color: theme.muted, fontSize: "1.7cqw", letterSpacing: "0.1em" }}
                  >
                    {column.short}
                  </span>
                ))}
              </div>

              {rows.length ? (
                rows.map((row) => (
                  <div key={row.id} className="py-[0.55cqw]" style={grid}>
                    <span
                      className="truncate"
                      style={{ fontFamily: "var(--font-mono)", fontSize: "2.1cqw", color: accent }}
                    >
                      {row.year || row.season || "—"}
                    </span>
                    {columns.map((column) => (
                      <span
                        key={column.key}
                        className="truncate text-center"
                        style={{ fontFamily: "var(--font-mono)", fontSize: "2.3cqw" }}
                      >
                        {row.values[column.key] || "—"}
                      </span>
                    ))}
                  </div>
                ))
              ) : (
                <p className="mt-[1cqw]" style={{ color: theme.muted, fontSize: "2cqw", lineHeight: 1.4 }}>
                  Season rows print here once the vault holds this athlete's numbers.
                </p>
              )}

              {hasCareer ? (
                <div className="mt-[0.6cqw] pt-[0.9cqw]" style={{ ...grid, borderTop: `1px solid ${theme.rule}` }}>
                  <span style={{ fontSize: "2.1cqw", fontWeight: 700, letterSpacing: "0.1em", color: accent }}>
                    CAREER
                  </span>
                  {columns.map((column) => (
                    <span
                      key={column.key}
                      className="truncate text-center"
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "2.4cqw",
                        fontWeight: 700,
                        color: accent,
                      }}
                    >
                      {career[column.key] || "—"}
                    </span>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <p className="mt-[1.4cqw]" style={{ color: theme.muted, fontSize: "2.1cqw", lineHeight: 1.4 }}>
              No statistics chosen for this card. The record and the timeline still tell the story.
            </p>
          )}
        </div>

        {badges.length ? (
          <div className="mt-[2%]" style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "1.8cqw" }}>
            <p style={{ color: accent, fontSize: "1.9cqw", letterSpacing: "0.2em" }}>ACHIEVEMENTS</p>
            <div className="mt-[1cqw] flex flex-wrap gap-[0.9cqw]">
              {badges.map((badge) => (
                <span
                  key={badge}
                  style={{
                    border: `1px solid ${accent}`,
                    color: accent,
                    fontSize: "1.85cqw",
                    padding: "0.35cqw 0.9cqw",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-[2%]" style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "1.8cqw" }}>
          <p style={{ color: accent, fontSize: "1.9cqw", letterSpacing: "0.2em" }}>CAREER TIMELINE</p>
          <ul className="mt-[0.9cqw] space-y-[0.5cqw]">
            {timeline.length ? (
              timeline.slice(0, 4).map((entry) => (
                <li key={entry.id || `${entry.season}-${entry.teamName}`} className="flex items-baseline gap-[1.6cqw]">
                  <span className="shrink-0" style={{ fontFamily: "var(--font-mono)", fontSize: "2cqw", color: accent }}>
                    {entry.year || entry.season}
                  </span>
                  <span className="min-w-0 truncate" style={{ fontSize: "2.2cqw" }}>
                    {entry.teamName || entry.level || "Big Walnut Ball Club"}
                  </span>
                </li>
              ))
            ) : (
              <li style={{ color: theme.muted, fontSize: "2cqw" }}>
                Season history appears here once statistics are imported.
              </li>
            )}
          </ul>
        </div>

        {recruitingLine ? (
          <p className="mt-[1.6%] truncate" style={{ color: theme.muted, fontSize: "1.85cqw", letterSpacing: "0.08em" }}>
            {recruitingLine}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between pt-[1.6cqw]" style={{ borderTop: `1px solid ${theme.rule}` }}>
          <span style={{ color: theme.muted, fontSize: "1.75cqw", letterSpacing: "0.16em" }}>BWBALL.CLUB</span>
          <span style={{ color: accent, fontSize: "1.75cqw", letterSpacing: "0.16em" }}>
            {card.edition || "BW Ball Club"}
          </span>
        </div>
      </div>

      {/* Frame for the back of the card (SVG), drawn behind the printed content */}
      <CardFrame themeKey={themeKey} side="back" accent={accent} />
    </div>
  );
}
