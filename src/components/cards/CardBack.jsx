import { Image } from "@/components/ui/image";
import { themeFor } from "@/lib/cardTemplates";
import { badgeList } from "@/lib/cardStats";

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

const RECRUITING_ROWS = [
  ["Height", "height"],
  ["Weight", "weight"],
  ["Bats", "bats"],
  ["Throws", "throws"],
  ["Primary", "primary"],
  ["Secondary", "secondary"],
  ["Class", "grad"],
  ["School", "school"],
];

// The back of the card is the athlete's record: every season read straight from
// the Stats Vault, the recruiting snapshot, the badges, and the profile QR.
export default function CardBack({ card = {}, className = "" }) {
  const theme = themeFor(card.theme || card.style);
  const accent = card.accent_color || theme.accent;
  const timeline = parseList(card.timeline);
  const recruiting = parseObject(card.recruiting);
  const badges = badgeList(card.badges);
  const facts = RECRUITING_ROWS.filter(([, key]) => recruiting[key]).slice(0, 6);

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
      <div className="flex h-full flex-col px-[6%] py-[5%]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p style={{ color: accent, fontSize: "2.4cqw", letterSpacing: "0.22em" }}>
              {theme.eyebrow}
            </p>
            <p
              className="truncate"
              style={{ fontFamily: "var(--font-display)", fontSize: "6.4cqw", fontWeight: 700, lineHeight: 1.05 }}
            >
              {card.player_name || "Player"}
            </p>
            <p className="truncate" style={{ color: theme.muted, fontSize: "2.5cqw", letterSpacing: "0.12em" }}>
              {[card.team_name, card.positions].filter(Boolean).join(" · ")}
            </p>
          </div>
          {card.qr_data ? (
            <div className="w-[16%] shrink-0 bg-white p-[0.6cqw]">
              <Image
                src={card.qr_data}
                alt="QR code to the player profile"
                fittingType="fill"
                className="h-full w-full object-contain"
              />
            </div>
          ) : null}
        </div>

        <div
          className="mt-[3%] flex-1 overflow-hidden"
          style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "2.4cqw" }}
        >
          <p style={{ color: accent, fontSize: "2.3cqw", letterSpacing: "0.2em" }}>CAREER TIMELINE</p>
          <ul className="mt-[1.6cqw] space-y-[1cqw]">
            {timeline.length ? (
              timeline.slice(0, 8).map((entry) => (
                <li key={entry.id || `${entry.season}-${entry.teamName}`} className="flex items-baseline gap-[2cqw]">
                  <span
                    className="shrink-0"
                    style={{ fontFamily: "var(--font-mono)", fontSize: "2.4cqw", color: accent }}
                  >
                    {entry.year || entry.season}
                  </span>
                  <span className="min-w-0 truncate" style={{ fontSize: "2.7cqw" }}>
                    {entry.teamName || entry.level || "Big Walnut Ball Club"}
                  </span>
                </li>
              ))
            ) : (
              <li style={{ color: theme.muted, fontSize: "2.5cqw" }}>
                Season history appears here once statistics are imported.
              </li>
            )}
          </ul>
        </div>

        {facts.length ? (
          <div className="mt-[2%]" style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "2.2cqw" }}>
            <p style={{ color: accent, fontSize: "2.3cqw", letterSpacing: "0.2em" }}>RECRUITING</p>
            <div className="mt-[1.4cqw] grid grid-cols-3 gap-x-[2cqw] gap-y-[1cqw]">
              {facts.map(([label, key]) => (
                <div key={key} className="min-w-0">
                  <p className="truncate" style={{ color: theme.muted, fontSize: "2cqw", letterSpacing: "0.1em" }}>
                    {label.toUpperCase()}
                  </p>
                  <p className="truncate" style={{ fontSize: "2.8cqw", fontWeight: 600 }}>
                    {recruiting[key]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {badges.length ? (
          <div className="mt-[2%] flex flex-wrap gap-[1cqw]">
            {badges.map((badge) => (
              <span
                key={badge}
                style={{
                  border: `1px solid ${accent}`,
                  color: accent,
                  fontSize: "2cqw",
                  padding: "0.4cqw 1cqw",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                {badge}
              </span>
            ))}
          </div>
        ) : null}

        <div
          className="mt-[2%] flex items-center justify-between"
          style={{ borderTop: `1px solid ${theme.rule}`, paddingTop: "1.6cqw" }}
        >
          <span style={{ color: theme.muted, fontSize: "2.1cqw", letterSpacing: "0.16em" }}>
            BWBALL.CLUB
          </span>
          <span style={{ color: accent, fontSize: "2.1cqw", letterSpacing: "0.16em" }}>
            {card.edition || "BW Ball Club"}
          </span>
        </div>
      </div>

      {/* Z3 — Nano overlay frame for the back, when the theme carries one */}
      {theme.overlay?.back ? (
        <Image
          src={theme.overlay.back}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
}