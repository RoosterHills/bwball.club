import { useEffect, useState } from "react";
import { useSignedImage } from "@/hooks/useSignedImage";
import { getOriginalImageUrl, parseWixMediaUrl } from "@/components/ui/image-helpers";
import { enhanceLowResPhoto } from "@/lib/photoClarity";
import {
  cardTypeFor,
  detectSport,
  photoTransform,
  sportEyebrow,
  themeFor,
  themeKeyFor,
} from "@/lib/cardTemplates";
import { badgeList, positionAbbr, statSlotsFor } from "@/lib/cardStats";
import { useTeamCrest } from "@/lib/teamCrest";
import baseballFieldBg from "@/assets/card-assets/baseball-field-bg.jpg";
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

// Always resolve the full-resolution original image URL (never a small
// compressed thumbnail) so 3x html2canvas exports stay razor-sharp at 300+ DPI.
const fullResUrl = (url) => {
  if (!url) return "";
  const parsed = parseWixMediaUrl(url);
  if (parsed) return getOriginalImageUrl(url, parsed);
  try {
    const u = new URL(url);
    // Strip common CDN resize query params while keeping signed tokens intact
    if (!u.searchParams.has("Signature") && !u.searchParams.has("token")) {
      ["w", "width", "h", "height", "q", "quality", "resize"].forEach((k) => u.searchParams.delete(k));
    }
    return u.toString();
  } catch {
    return url;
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
  const rawPhoto = fullResUrl(signed || card.image);
  const sport = detectSport(card);
  const isHeadshot = card.crop === "headshot";
  const showFieldBg = sport === "baseball" && (isHeadshot || !rawPhoto);
  const [enhancedUrl, setEnhancedUrl] = useState(null);

  useEffect(() => {
    let alive = true;
    setEnhancedUrl(null);
    if (!rawPhoto || (isHeadshot && card.cutout_image)) return undefined;
    enhanceLowResPhoto(rawPhoto).then((result) => {
      if (alive && result) setEnhancedUrl(result);
    });
    return () => {
      alive = false;
    };
  }, [rawPhoto, isHeadshot, card.cutout_image]);

  const photo = isHeadshot && card.cutout_image ? card.cutout_image : enhancedUrl || rawPhoto;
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
        {showFieldBg ? (
          <img
            src={baseballFieldBg}
            alt=""
            crossOrigin="anonymous"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        {photo ? (
          <div
            className="relative h-full w-full"
            style={{ transform: photoTransform(card), transformOrigin: "50% 42%" }}
          >
            <img
              src={photo}
              alt={card.player_name || "Player card"}
              crossOrigin="anonymous"
              decoding="sync"
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
        ) : !showFieldBg ? (
          <div
            className="flex h-full w-full items-center justify-center opacity-40"
            style={{ fontSize: "9cqw", fontFamily: "var(--font-display)" }}
          >
            BW
          </div>
        ) : null}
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

      {/* Z4 — Top-Left integrated team/club header tab text (generous vertical room for html2canvas) */}
      <div
        className="absolute flex items-center"
        style={{ zIndex: 4, left: "4.6%", top: "2.1%", width: "47.5%", height: "5%" }}
      >
        <span
          className="block whitespace-nowrap"
          style={{
            color: "#f7f3e8",
            fontSize: "2.25cqw",
            fontWeight: 700,
            letterSpacing: "0.16em",
            lineHeight: 1.35,
            textTransform: "uppercase",
            padding: "0.25cqw 0",
          }}
        >
          {tabText}
        </span>
      </div>

      {/* Z4 — Top-Right foil stamp & jersey # shield */}
      <div
        className="absolute flex flex-col items-center justify-center text-center"
        style={{ zIndex: 4, left: "80.2%", top: "2.2%", width: "16.4%", height: "10.6%" }}
      >
        <span
          style={{
            color: accent,
            fontSize: "2.05cqw",
            fontWeight: 800,
            letterSpacing: "0.14em",
            lineHeight: 1.3,
          }}
        >
          BW &apos;{yearStamp}
        </span>
        <div className="mt-[0.3cqw] flex flex-col items-center">
          <span
            style={{
              color: "#ffffff",
              fontFamily: "var(--font-display)",
              fontSize: card.jersey_number ? "5cqw" : "3.4cqw",
              fontWeight: 800,
              lineHeight: 1.12,
            }}
          >
            {card.jersey_number ? `#${card.jersey_number}` : position || "BW"}
          </span>
          {card.jersey_number && position ? (
            <span
              style={{
                color: accent,
                fontSize: "1.95cqw",
                fontWeight: 700,
                letterSpacing: "0.14em",
                lineHeight: 1.25,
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
        style={{ zIndex: 5, left: "4.5%", top: `${75.4 + shiftPct}%`, maxWidth: "48%" }}
      >
        <span
          className="inline-block whitespace-nowrap"
          style={{
            background: "rgba(12, 13, 18, 0.92)",
            border: `1.5px solid ${accent}`,
            color: accent,
            fontSize: "2.05cqw",
            fontWeight: 800,
            letterSpacing: "0.15em",
            lineHeight: 1.35,
            textTransform: "uppercase",
            padding: "0.45cqw 1.7cqw",
          }}
        >
          {shieldTag}
        </span>
      </div>

      {/* Z5 — Bottom-Left overlapping official transparent Eagle logo (~94px on 750×1050 canvas) */}
      <div
        className="absolute"
        style={{
          zIndex: 6,
          left: "3%",
          top: `${84.2 + shiftPct}%`,
          width: "12.6%",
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
          frameless={crest.frameless}
        />
      </div>

      {/* Z4 — Bottom-Right slanted nameplate (Player Name) with generous vertical clearance */}
      <div
        className="absolute flex items-center"
        style={{
          zIndex: 4,
          left: "18.8%",
          top: `${81.1 + shiftPct}%`,
          width: "77.2%",
          height: "8.2%",
        }}
      >
        <span
          className="block w-full whitespace-nowrap"
          style={{
            color: "#ffffff",
            fontFamily: "var(--font-display)",
            fontSize: "6.7cqw",
            fontWeight: 800,
            lineHeight: 1.22,
            textTransform: "uppercase",
            letterSpacing: "0.02em",
            padding: "0.25cqw 0",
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
          left: "18.8%",
          top: `${88.8 + shiftPct}%`,
          width: "77.2%",
          height: "4.6%",
        }}
      >
        <span
          className="block w-full whitespace-nowrap"
          style={{
            color: "#111216",
            fontSize: "2.2cqw",
            fontWeight: 800,
            letterSpacing: "0.11em",
            textTransform: "uppercase",
            lineHeight: 1.35,
            padding: "0.2cqw 0",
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
            left: "23.2%",
            top: "89.1%",
            width: "73.4%",
            height: "7.9%",
            background: "rgba(12, 13, 18, 0.94)",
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
                  className="block whitespace-nowrap"
                  style={{
                    color: accent,
                    fontSize: "1.85cqw",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    lineHeight: 1.3,
                    textTransform: "uppercase",
                  }}
                >
                  {slot.short || slot.label}
                </span>
                <span
                  className="block whitespace-nowrap"
                  style={{
                    color: "#ffffff",
                    fontFamily: "var(--font-mono)",
                    fontSize: "3.6cqw",
                    fontWeight: 800,
                    lineHeight: 1.25,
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
        <img
          src={fullResUrl(theme.frameBreak)}
          alt=""
          crossOrigin="anonymous"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: 7 }}
        />
      ) : null}
    </div>
  );
}
