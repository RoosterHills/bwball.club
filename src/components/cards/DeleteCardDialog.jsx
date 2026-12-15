import { Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN } from "@/lib/styles";
import { cardTypeFor } from "@/lib/cardTemplates";
import CardFront from "./CardFront";

/**
 * Coach / admin deletion confirm — Eagle Red action, clear archive language.
 * Parents never see this unless they have delete access.
 */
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
      <DialogContent className="max-w-md rounded-none border-border">
        <DialogHeader>
          <DialogTitle className="display text-2xl tracking-tight">
            Remove this card from the archive?
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            Coaches and admins can remove a card that shouldn&apos;t stay in the club yearbook.
            This permanently deletes it — families won&apos;t see it on the player page anymore.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 grid gap-4 sm:grid-cols-[140px_1fr]">
          <div className="mx-auto w-[140px] overflow-hidden border border-border bg-secondary shadow-sm">
            <CardFront card={card} />
          </div>
          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Player
              </p>
              <p className="font-semibold">{card.player_name || "—"}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Season
              </p>
              <p>{season}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Card type
              </p>
              <p>{typeLabel}</p>
            </div>
            {card.team_name ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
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
            Keep card
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={(e) => {
              e.preventDefault();
              onConfirm?.(card);
            }}
            className="inline-flex items-center gap-1.5 bg-[hsl(var(--destructive))] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-destructive-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete forever
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
