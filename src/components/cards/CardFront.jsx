import { Image } from "@/components/ui/image";
import { useSignedImage } from "@/hooks/useSignedImage";
import { photoTransform, sportEyebrow, themeFor, themeKeyFor } from "@/lib/cardTemplates";
import { badgeList, positionAbbr, statSlotsFor } from "@/lib/cardStats";
import { useTeamCrest } from "@/lib/teamCrest";
import CardFrame from "./CardFrame";
import TeamCrest from "./TeamCrest";

// One renderer prints every theme on the Nano canvas (750 × 1050, 5:7). The
// zones come from the theme's coordinate map, and the layers are painted in
// order: Z1 background, Z2 photo, Z3 frame, Z4 data, Z5 break.
// The top of the card is open: a small pill names the program in the corner,
// so the player's face is never covered by a bar.
const parseObject = (value) => {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const Zone = ({ zone, className = "", style, children }) => (
  <div
    className={className}
    style={{
      position: "absolute",
      left: `${zone.x}%`,
      top: `${zone.y}%`,
      width: `${zone.w}%`,
      height: `${zone.h}%`,
      ...style,
    }}
  >
    {children}
  </div>
);

export default function CardFront({ card = {}, className = "" }) {
  const themeKey = themeKeyFor(card.theme || card.style);
  const theme = themeFor(themeKey);
  const layout = theme.layout;
  const accent = card.accent_color || theme.accent;
  const signed = useSignedImage(card.photo_uri);
  const photo = signed || card.image;
  const slots = statSlotsFor(card);
  // Recruiting always prints its numbers; every other theme can opt in to three.
  const barSlots = theme.showStats ? slots : card.show_front_stats ? slots.slice(0, 3) : [];
  const badges = badgeList(card.badges);
  const recruiting = parseObject(card.recruiting);
  const gradYear = recruiting.grad || "";
  const teamLine = [card.team_name, card.positions].filter(Boolean).join(" · ");
  const crest = useTeamCrest(card);
  const position = positionAbbr(card.positions);
  const hasShield = Boolean(card.jersey_number || position);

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
      {/* Z1: background image, when the theme carries one */}
      {theme.background ? (
        <Image
          src={theme.background}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 1 }}
        />
      ) : null}

      {/* Z2: player photo, framed by the crop plus the coach's zoom and pan */}
      <Zone zone={layout.photo} style={{ zIndex: 2 }}>
        <div className="h-full w-full overflow-hidden" style={{ background: theme.photoBase }}>
          {photo ? (
            <div className="h-full w-full" style={{ transform: photoTransform(card), transformOrigin: "50% 42%" }}>
              <Image
                src={photo}
                alt={card.player_name || "Player card"}
                fittingType="fill"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div
              className="flex h-full w-full items-center justify-center opacity-40"
              style={{ fontSize: "7cqw", fontFamily: "var(--font-display)" }}
            >
              BW
            </div>
          )}
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent 62%)" }}
        />
      </Zone>

      {/* Z3: collectible frame (SVG), with its nameplate and shield */}
      <CardFrame themeKey={themeKey} side="front" accent={accent} layout={layout} />

      {/* Z4: dynamic data */}
      <Zone zone={layout.eyebrow} style={{ zIndex: 4 }}>
        <span
          className="inline-block max-w-full truncate"
          style={{
            background: "rgba(0,0,0,0.58)",
            border: `1px solid ${accent}`,
            borderRadius: "999px",
            color: accent,
            padding: "0.5cqw 2.2cqw",
            fontSize: "2.2cqw",
            letterSpacing: "0.2em",
            fontWeight: 600,
            lineHeight: 1.3,
          }}
        >
          {sportEyebrow(theme, card)}
        </span>
      </Zone>

      {hasShield ? (
        <Zone
          zone={layout.shield}
          style={{
            zIndex: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            paddingTop: "1cqw",
          }}
        >
          {position ? (
            <span style={{ color: accent, fontSize: "2.3cqw", letterSpacing: "0.14em", fontWeight: 700, lineHeight: 1.1 }}>
              {position}
            </span>
          ) : null}
          {card.jersey_number ? (
            <span
              style={{
                color: accent,
                fontFamily: "var(--font-display)",
                fontSize: "6.6cqw",
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              #{card.jersey_number}
            </span>
          ) : null}
        </Zone>
      ) : null}

      {badges.length ? (
        <Zone
          zone={layout.badges}
          className="flex flex-wrap content-end gap-[1cqw] overflow-hidden"
          style={{ zIndex: 4 }}
        >
          {badges.map((badge) => (
            <span
              key={badge}
              className="truncate"
              style={{
                background: "rgba(0,0,0,0.55)",
                color: accent,
                border: `1px solid ${accent}`,
                fontSize: "2.1cqw",
                padding: "0.5cqw 1.1cqw",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                maxWidth: "100%",
              }}
            >
              {badge}
            </span>
          ))}
        </Zone>
      ) : null}

      <Zone zone={layout.name} style={{ zIndex: 4 }}>
        <span
          className="block truncate"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "8.4cqw",
            fontWeight: 700,
            lineHeight: 1,
            textTransform: "uppercase",
            letterSpacing: "0.01em",
          }}
        >
          {card.player_name || "Player"}
        </span>
      </Zone>

      {/* Team crest: the logo, or the team's initials when no logo is uploaded */}
      <Zone zone={layout.crest} style={{ zIndex: 4 }}>
        <TeamCrest logo={crest.logo} color={crest.color} ink={crest.ink} label={crest.label} accent={accent} />
      </Zone>

      <Zone zone={layout.team} style={{ zIndex: 4 }}>
        <span
          className="block truncate"
          style={{ color: theme.muted, fontSize: "2.7cqw", letterSpacing: "0.14em", textTransform: "uppercase" }}
        >
          {teamLine}
        </span>
        {gradYear ? (
          <span
            className="block truncate"
            style={{ color: accent, fontSize: "2.1cqw", letterSpacing: "0.2em", textTransform: "uppercase" }}
          >
            Class of {gradYear}
          </span>
        ) : null}
      </Zone>

      {/* Front stat callout: a full-width band across the bottom of the photo area */}
      {barSlots.length ? (
        <div
          className="absolute left-0 right-0"
          style={{
            zIndex: 4,
            top: `${layout.stats.y}%`,
            height: `${layout.stats.h}%`,
            background: theme.statBand || "rgba(0,0,0,0.42)",
            borderTop: `2px solid ${accent}`,
            borderBottom: `1px solid ${theme.rule}`,
          }}
        >
          <div
            className="grid h-full items-center px-[6%]"
            style={{ gridTemplateColumns: `repeat(${barSlots.length}, minmax(0, 1fr))`, gap: "2cqw" }}
          >
            {barSlots.map((slot) => (
              <div key={slot.key || slot.label} className="min-w-0 text-center">
                <span
                  className="block truncate"
                  style={{ color: theme.muted, fontSize: "2.1cqw", letterSpacing: "0.12em", textTransform: "uppercase" }}
                >
                  {slot.short || slot.label}
                </span>
                <span
                  className="block truncate"
                  style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "4.6cqw", lineHeight: 1.2 }}
                >
                  {slot.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Zone zone={layout.edition} style={{ zIndex: 4 }}>
        <span
          className="block truncate"
          style={{ color: accent, fontSize: "2.2cqw", letterSpacing: "0.2em", textTransform: "uppercase" }}
        >
          {card.edition || "BW Ball Club"}
        </span>
      </Zone>

      {/* Z5: optional frame break */}
      {theme.frameBreak ? (
        <Image
          src={theme.frameBreak}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 5 }}
        />
      ) : null}
    </div>
  );
}
