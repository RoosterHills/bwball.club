import { Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN } from "@/lib/styles";
import { cardTypeFor } from "@/lib/cardTemplates";
import CardFront from "./CardFront";

export default function DeleteCardDialog({
  open,
  onOpenChange,
  card = null,
  deleting = false,
  onConfirm,
}) {
  if (!card) return null;

  const typeLabel = cardTypeFor(card.card_type).label;
  const season = card.season || card.edition || "—";

  return (
    <Dialog open={open} onOpenChange={(next) => !deleting && onOpenChange?.(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Delete this trading card?</DialogTitle>
          <DialogDescription>
            This permanently removes the saved card from the club archive. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 grid gap-4 sm:grid-cols-[140px_1fr]">
          <div className="mx-auto w-[140px] overflow-hidden border border-border shadow-sm">
            <CardFront card={card} />
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Player
              </p>
              <p className="font-semibold">{card.player_name || "—"}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Season
              </p>
              <p>{season}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Card type
              </p>
              <p>{typeLabel}</p>
            </div>
            {card.team_name ? (
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Team
                </p>
                <p>{card.team_name}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={deleting}
            onClick={(e) => {
              e.preventDefault();
              onOpenChange?.(false);
            }}
            className={BTN.ghost}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={(e) => {
              e.preventDefault();
              onConfirm?.(card);
            }}
            className="inline-flex items-center gap-1.5 border border-red-600 bg-red-600 px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete card
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
