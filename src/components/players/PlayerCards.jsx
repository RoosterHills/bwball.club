import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2 } from "lucide-react";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";
import CardFront from "@/components/cards/CardFront";
import CardBack from "@/components/cards/CardBack";
import CardStudio from "./CardStudio";

export default function PlayerCards({
  cards = [],
  player,
  teamLabel,
  sport,
  photos,
  stats = [],
  onReload,
  canDelete,
}) {
  const [open, setOpen] = useState(false);
  const [backs, setBacks] = useState({});

  const remove = async (card) => {
    await base44.entities.TradingCard.delete(card.id);
    onReload?.();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
          Build a collectible from this athlete's own record: pick the card type, a photo from the club
          archive, the four numbers that tell their story, and a theme. The Trading Card Coach helps
          with every choice, and the back of the card carries their career timeline.
        </p>
        <button type="button" onClick={() => setOpen(true)} className={BTN.primary}>
          <Plus className="h-3.5 w-3.5" /> Create a card
        </button>
      </div>

      {cards.length ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.id} className="group relative">
              {backs[card.id] ? <CardBack card={card} /> : <CardFront card={card} />}

              <button
                type="button"
                onClick={() => setBacks((current) => ({ ...current, [card.id]: !current[card.id] }))}
                className={cn(
                  "absolute bottom-1.5 left-1.5 bg-black/55 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-white/85 transition-opacity",
                  "opacity-0 group-hover:opacity-100 focus:opacity-100"
                )}
              >
                {backs[card.id] ? "Front" : "Back"}
              </button>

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
          No cards yet. The coach can build the first one from the best photo already in the archive.
        </p>
      )}

      <CardStudio
        open={open}
        onOpenChange={setOpen}
        player={player}
        teamLabel={teamLabel}
        sport={sport}
        photos={photos}
        stats={stats}
        onCreated={onReload}
      />
    </div>
  );
}