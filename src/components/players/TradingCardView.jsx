import { Image } from "@/components/ui/image";
import { styleFor } from "@/lib/cardStyles";

// The card front. Palette and type come from the chosen style; everything
// printed on it is pulled from the player's permanent record.
export default function TradingCardView({ card, className = "" }) {
  const style = styleFor(card.style);
  const accent = card.accent_color || style.accent;
  const photo = card.image;

  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden border ${className}`}
      style={{ background: style.surface, color: style.ink, borderColor: style.rule }}
    >
      <div className="relative h-[58%] overflow-hidden">
        {photo ? (
          <Image
            src={photo}
            alt={card.player_name || "Player card"}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center opacity-40">
            <span className="num text-3xl font-semibold">BW</span>
          </div>
        )}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent 65%)" }}
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 py-2">
          <span
            className="text-[7px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: accent }}
          >
            {style.eyebrow}
          </span>
          {card.jersey_number ? (
            <span className="num text-lg font-semibold leading-none" style={{ color: accent }}>
              {card.jersey_number}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex h-[42%] flex-col justify-between px-3.5 pb-3 pt-2.5">
        <div>
          <p
            className="truncate text-[15px] font-bold uppercase leading-tight tracking-[0.02em]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {card.player_name}
          </p>
          <p className="mt-0.5 truncate text-[8px] uppercase tracking-[0.16em]" style={{ color: style.muted }}>
            {[card.team_name, card.positions].filter(Boolean).join(" · ")}
          </p>
        </div>

        {card.stats_snapshot ? (
          <p
            className="num mt-1.5 border-t border-b py-1.5 text-[9px] leading-relaxed"
            style={{ borderColor: style.rule, color: style.ink }}
          >
            {card.stats_snapshot}
          </p>
        ) : null}

        <div>
          {card.honors ? (
            <p className="line-clamp-2 text-[8px] leading-snug" style={{ color: style.muted }}>
              {card.honors}
            </p>
          ) : null}
          <p className="mt-1 text-[7px] uppercase tracking-[0.2em]" style={{ color: accent }}>
            {card.edition || "Big Walnut Ball Club"}
          </p>
        </div>
      </div>
    </div>
  );
}