import { Image } from "@/components/ui/image";
import { Sparkles, X } from "lucide-react";
import RosterChips from "@/components/players/bulk/RosterChips";
import { LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const SHOT_TYPES = [
  { key: "portrait", label: "Portrait" },
  { key: "action", label: "Action" },
  { key: "team", label: "Team" },
  { key: "celebration", label: "Celebration" },
];

// One photo, tagged by hand: who is in it, what kind of shot it is, and whether
// it should lead the card builder or the recruiting page.
export default function PhotoTagger({ item, roster, rosterLoading, aiNote, onUpdate, onClose }) {
  return (
    <div className="border border-accent/40 bg-card p-3">
      <div className="flex items-start gap-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden border border-border bg-secondary">
          <Image
            src={item.preview}
            alt={item.file.name}
            fittingType="fill"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{item.file.name}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {item.players.length} tagged · {item.shot_type}
          </p>
          {aiNote ? (
            <p className="mt-1 flex items-start gap-1 text-[11px] leading-relaxed text-accent">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0" /> {aiNote}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close this photo"
          className="text-muted-foreground transition-colors hover:text-accent"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3">
        <p className={LABEL}>Who is in this photo?</p>
        <RosterChips
          players={roster}
          selected={item.players}
          loading={rosterLoading}
          onChange={(players) => onUpdate({ players, custom: true })}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className={LABEL}>Shot type</p>
          <div className="flex flex-wrap gap-1.5">
            {SHOT_TYPES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => onUpdate({ shot_type: option.key })}
                className={cn(
                  "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                  item.shot_type === option.key
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-foreground/65 hover:border-accent"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className={LABEL}>Best of the batch</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onUpdate({ card_candidate: !item.card_candidate })}
              className={cn(
                "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                item.card_candidate
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-foreground/65 hover:border-accent"
              )}
            >
              Trading card
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ recruiting_candidate: !item.recruiting_candidate })}
              className={cn(
                "border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                item.recruiting_candidate
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-foreground/65 hover:border-accent"
              )}
            >
              Recruiting
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}