import { Image } from "@/components/ui/image";
import { useSignedImage } from "@/hooks/useSignedImage";
import { cropStyle, sportEyebrow, themeFor } from "@/lib/cardTemplates";
import { badgeList, statSlotsFor } from "@/lib/cardStats";
import CardFrame from "./CardFrame";

// One renderer prints every theme on the Nano canvas (750 × 1050, 5:7). The
// zones come from the theme's coordinate map, and the five Nano layers are
// painted in order: Z1 background, Z2 photo, Z3 overlay frame, Z4 data, Z5 break.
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
  const theme = themeFor(card.theme || card.style);
  const layout = theme.layout;
  const accent = card.accent_color || theme.accent;
  const signed = useSignedImage(card.photo_uri);
  const photo = signed || card.image;
  const slots = statSlotsFor(card);
  const badges = badgeList(card.badges);
  const recruiting = parseObject(card.recruiting);
  const gradYear = recruiting.grad || "";
  const teamLine = [card.team_name, card.positions].filter(Boolean).join(" · ");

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
      {/* Z1 — background image, when the theme carries one */}
      {theme.background ? (
        <Image
          src={theme.background}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 1 }}
        />
      ) : null}

      {/* Z2 — player photo */}
      <Zone zone={layout.photo} style={{ zIndex: 2 }}>
        <div className="h-full w-full overflow-hidden" style={{ background: theme.photoBase }}>
          {photo ? (
            <div
              className="h-full w-full"
              style={{ transform: cropStyle(card.crop), transformOrigin: "50% 42%" }}
            >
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

      {/* Z3 — overlay frame: custom Nano PNG if provided, otherwise inline SVG sports-card frame */}
      {theme.overlay?.front ? (
        <Image
          src={theme.overlay.front}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 3 }}
        />
      ) : (
        <CardFrame themeKey={card.theme || card.style} side="front" accent={accent} />
      )}

      {/* Z4 — dynamic data */}
      <Zone zone={layout.eyebrow} style={{ zIndex: 4 }}>
        <span
          className="block truncate"
          style={{ color: accent, fontSize: "2.6cqw", letterSpacing: "0.22em", fontWeight: 600 }}
        >
          {sportEyebrow(theme, card)}
        </span>
      </Zone>

      {card.jersey_number ? (
        <Zone zone={layout.number} style={{ zIndex: 4, textAlign: "right" }}>
          <span
            style={{
              color: accent,
              fontFamily: "var(--font-display)",
              fontSize: "6cqw",
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            {card.jersey_number}
          </span>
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

      {/* Statistics are a theme choice, never the default: the player is the hero
          and the numbers live on the back of the card. */}
      {theme.showStats && slots.length ? (
        <Zone
          zone={layout.stats}
          className="grid grid-cols-4 items-start overflow-hidden"
          style={{ zIndex: 4, borderTop: `1px solid ${theme.rule}`, paddingTop: "1.4cqw" }}
        >
          {slots.map((slot) => (
            <div key={slot.key || slot.label} className="min-w-0 text-center">
              <span
                className="block truncate"
                style={{ color: theme.muted, fontSize: "2.1cqw", letterSpacing: "0.1em" }}
              >
                {slot.short || slot.label}
              </span>
              <span
                className="block truncate"
                style={{ fontSize: "3.8cqw", fontWeight: 700, fontFamily: "var(--font-mono)", lineHeight: 1.25 }}
              >
                {slot.value}
              </span>
            </div>
          ))}
        </Zone>
      ) : null}

      <Zone zone={layout.edition} style={{ zIndex: 4 }}>
        <span
          className="block truncate"
          style={{ color: accent, fontSize: "2.2cqw", letterSpacing: "0.2em", textTransform: "uppercase" }}
        >
          {card.edition || "BW Ball Club"}
        </span>
      </Zone>

      {/* Z5 — optional frame break */}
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