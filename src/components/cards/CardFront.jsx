import { Image } from "@/components/ui/image";
import { useSignedImage } from "@/hooks/useSignedImage";
import {
  cardTypeFor,
  photoTransform,
  sportEyebrow,
  themeFor,
  themeKeyFor,
} from "@/lib/cardTemplates";
import { badgeList, positionAbbr, statSlotsFor } from "@/lib/cardStats";
import { useTeamCrest } from "@/lib/teamCrest";
import CardFrame from "./CardFrame";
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

// Authentic Topps Flagship Portrait Front (750 × 1050 / 5:7):
// - ~92% full-bleed player photo inside a crisp 26px high-contrast collector border
// - Top-left notched geometric team/club tab
// - Top-right foil stamp + jersey # shield (clear of the face)
// - Bottom-left overlapping Team/Club logo breaking across the border corner
//   with Card Type / milestone shield stacked cleanly above it
// - Bottom-right slanted nameplate + high-contrast Position/Team/Class bar
//   (+ optional 3 front key stats tucked cleanly underneath)
export default function CardFront({ card = {}, className = "" }) {
  const themeKey = themeKeyFor(card.theme || card.style);
  const theme = themeFor(themeKey);
  const accent = card.accent_color || theme.accent;
  const signed = useSignedImage(card.photo_uri);
  const photo = signed || card.image;
  const slots = statSlotsFor(card);
  const hasFrontStats = Boolean((theme.showStats || card.show_front_stats) && slots.length);
  const barSlots = hasFrontStats ? slots.slice(0, 3) : [];
  const badges = badgeList(card.badges);
  const recruiting = parseObject(card.recruiting);
  const gradYear = card.grad_year || recruiting.grad || "";
  const crest = useTeamCrest(card);
  const position = positionAbbr(card.positions);
  const typeInfo = cardTypeFor(card.card_type);
  const yearStamp =
    String(card.season || card.edition || "").match(/20(\d{2})/)?.[1] ||
    String(new Date().getFullYear()).slice(-2);

  // Position • Team • Class Year line for the high-contrast accent bar
  const subParts = [
    position || card.positions,
    card.team_name,
    gradYear ? `CLASS OF ${gradYear}` : "",
  ].filter(Boolean);
  const subLine = subParts.join("  •  ");

  // Top-left tab shows custom headline if provided, otherwise sport-aware club header
  const tabText = card.headline?.trim() || sportEyebrow(theme, card);

  // Stacked shield label above the bottom-left crest: top badge or card type
  const shieldTag = badges[0] || (card.card_type && card.card_type !== "career" ? typeInfo.label : "BW CLUB");

  // Vertical shift when 3 front stats are enabled (matches CardFrame.jsx)
  const shiftPct = hasFrontStats ? -5.14 : 0;

  return (
    <div
      className={`relative aspect-[5/7] overflow-hidden ${className}`}
      style={{
        containerType: "inline-size",
        background: "#121318",
        color: "#f8f6f0",
      }}
    >
      {/* Z2 — Full-bleed player photo (~92% inside the 26px collector border) */}
      <div
        className="absolute overflow-hidden"
        style={{
          zIndex: 2,
          left: "3.4%",
          top: "2.4%",
          width: "93.2%",
          height: "95.2%",
          background: theme.photoBase,
        }}
      >
        {photo ? (
          <div
            className="h-full w-full"
            style={{ transform: photoTransform(card), transformOrigin: "50% 42%" }}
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
            style={{ fontSize: "9cqw", fontFamily: "var(--font-display)" }}
          >
            BW
          </div>
        )}
        {/* Subtle bottom scrim so the overlapping ribbons & badges pop cleanly */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{
            height: "36%",
            background: "linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.22) 55%, transparent 100%)",
          }}
        />
      </div>

      {/* Z3 — Topps-style SVG outer collector border, notched tab, shield & slanted nameplate */}
      <CardFrame
        themeKey={themeKey}
        accent={accent}
        teamColor={crest.color}
        hasFrontStats={hasFrontStats}
      />

      {/* Z4 — Top-Left integrated team/club header tab text */}
      <div
        className="absolute flex items-center"
        style={{ zIndex: 4, left: "4.6%", top: "2.4%", width: "48%", height: "4.4%" }}
      >
        <span
          className="block truncate"
          style={{
            color: "#f7f3e8",
            fontSize: "2.35cqw",
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          {tabText}
        </span>
      </div>

      {/* Z4 — Top-Right foil stamp & jersey # shield */}
      <div
        className="absolute flex flex-col items-center justify-between text-center"
        style={{ zIndex: 4, left: "80.2%", top: "2.4%", width: "16.4%", height: "10.2%", padding: "0.4cqw 0" }}
      >
        <span
          style={{
            color: accent,
            fontSize: "2.1cqw",
            fontWeight: 800,
            letterSpacing: "0.14em",
            lineHeight: 1.2,
          }}
        >
          BW &apos;{yearStamp}
        </span>
        <div className="flex flex-col items-center leading-none">
          <span
            style={{
              color: "#ffffff",
              fontFamily: "var(--font-display)",
              fontSize: card.jersey_number ? "5.4cqw" : "3.6cqw",
              fontWeight: 800,
              lineHeight: 0.95,
            }}
          >
            {card.jersey_number ? `#${card.jersey_number}` : position || "BW"}
          </span>
          {card.jersey_number && position ? (
            <span
              style={{
                color: accent,
                fontSize: "2cqw",
                fontWeight: 700,
                letterSpacing: "0.14em",
                marginTop: "0.3cqw",
              }}
            >
              {position}
            </span>
          ) : null}
        </div>
      </div>

      {/* Z4 — Stacked Card Type / Milestone shield above the bottom-left crest */}
      <div
        className="absolute flex items-end"
        style={{ zIndex: 5, left: "4.5%", top: `${75.8 + shiftPct}%`, maxWidth: "46%" }}
      >
        <span
          className="inline-block truncate"
          style={{
            background: "rgba(12, 13, 18, 0.9)",
            border: `1.5px solid ${accent}`,
            color: accent,
            fontSize: "2.1cqw",
            fontWeight: 800,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            padding: "0.6cqw 1.8cqw",
          }}
        >
          {shieldTag}
        </span>
      </div>

      {/* Z5 — Bottom-Left overlapping Team/Club Logo breaking across the border corner */}
      <div
        className="absolute"
        style={{
          zIndex: 6,
          left: "2.4%",
          top: `${81.8 + shiftPct}%`,
          width: "19.5%",
          aspectRatio: "1 / 1",
        }}
      >
        <TeamCrest
          logo={crest.logo}
          color={crest.color}
          ink={crest.ink}
          label={crest.label}
          sport={crest.sport}
          accent={accent}
          size="front"
        />
      </div>

      {/* Z4 — Bottom-Right slanted nameplate (Player Name) */}
      <div
        className="absolute flex items-center"
        style={{
          zIndex: 4,
          left: "23.5%",
          top: `${81.5 + shiftPct}%`,
          width: "72%",
          height: "7.5%",
        }}
      >
        <span
          className="block w-full truncate"
          style={{
            color: "#ffffff",
            fontFamily: "var(--font-display)",
            fontSize: "7.2cqw",
            fontWeight: 800,
            lineHeight: 1,
            textTransform: "uppercase",
            letterSpacing: "0.02em",
          }}
        >
          {card.player_name || "Player"}
        </span>
      </div>

      {/* Z4 — High-contrast Position • Team • Class Year accent bar */}
      <div
        className="absolute flex items-center"
        style={{
          zIndex: 4,
          left: "23.5%",
          top: `${89.1 + shiftPct}%`,
          width: "72%",
          height: "4%",
        }}
      >
        <span
          className="block w-full truncate"
          style={{
            color: "#111216",
            fontSize: "2.35cqw",
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            lineHeight: 1.1,
          }}
        >
          {subLine || "BIG WALNUT BALL CLUB"}
        </span>
      </div>

      {/* Z4 — Optional 3 Front Key Stats tucked cleanly below the nameplate bar */}
      {barSlots.length ? (
        <div
          className="absolute flex items-center"
          style={{
            zIndex: 4,
            left: "23.5%",
            top: "89.2%",
            width: "73%",
            height: "7.6%",
            background: "rgba(12, 13, 18, 0.92)",
            borderTop: `2px solid ${accent}`,
            borderBottom: `1px solid ${accent}`,
          }}
        >
          <div
            className="grid w-full items-center px-[2%]"
            style={{ gridTemplateColumns: `repeat(${barSlots.length}, minmax(0, 1fr))` }}
          >
            {barSlots.map((slot) => (
              <div key={slot.key || slot.label} className="min-w-0 text-center">
                <span
                  className="block truncate"
                  style={{
                    color: accent,
                    fontSize: "1.9cqw",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                  }}
                >
                  {slot.short || slot.label}
                </span>
                <span
                  className="block truncate"
                  style={{
                    color: "#ffffff",
                    fontFamily: "var(--font-mono)",
                    fontSize: "3.9cqw",
                    fontWeight: 800,
                    lineHeight: 1.1,
                  }}
                >
                  {slot.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Z5 — optional Nano frameBreak image */}
      {theme.frameBreak ? (
        <Image
          src={theme.frameBreak}
          alt=""
          fittingType="fill"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 7 }}
        />
      ) : null}
    </div>
  );
}
