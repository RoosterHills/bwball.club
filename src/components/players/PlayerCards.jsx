import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2 } from "lucide-react";
import { BTN } from "@/lib/styles";
import CardStudio from "./CardStudio";
import TradingCardView from "./TradingCardView";

export default function PlayerCards({
  cards = [],
  player,
  teamLabel,
  sport,
  photos,
  latestStat,
  liveStats,
  onReload,
  canDelete,
}) {
  const [open, setOpen] = useState(false);

  const remove = async (card) => {
    await base44.entities.TradingCard.delete(card.id);
    onReload?.();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
          Cards are built from this player's own record and a photo already in the club archive.
          Baseball, basketball, vintage, elite, championship and alumni editions.
        </p>
        <button type="button" onClick={() => setOpen(true)} className={BTN.primary}>
          <Plus className="h-3.5 w-3.5" /> Create a card
        </button>
      </div>

      {cards.length ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.id} className="group relative">
              <TradingCardView
                card={liveStats ? { ...card, stats_snapshot: liveStats } : card}
              />
              {canDelete?.(card) ? (
                <button
                  type="button"
                  onClick={() => remove(card)}
                  aria-label="Delete card"
                  className="absolute right-1.5 top-1.5 bg-black/50 p-1.5 text-white/80 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-6 border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
          No cards yet. Build the first one from a tagged photo.
        </p>
      )}

      <CardStudio
        open={open}
        onOpenChange={setOpen}
        player={player}
        teamLabel={teamLabel}
        sport={sport}
        photos={photos}
        latestStat={latestStat}
        onCreated={onReload}
      />
    </div>
  );
}