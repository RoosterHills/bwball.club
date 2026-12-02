import { Loader2, Sparkles, X } from "lucide-react";
import { BTN, LABEL } from "@/lib/styles";
import { slotFor } from "@/lib/cardStats";
import { cn } from "@/lib/utils";

export default function StatsStep({ draft, update, career = [], favorites = [], onAskCoach, asking, coachNote }) {
  const slots = draft.stat_slots || [];

  const toggle = (key) => {
    const exists = slots.some((slot) => slot.key === key);
    if (exists) {
      update({ stat_slots: slots.filter((slot) => slot.key !== key) });
      return;
    }
    if (slots.length >= 4) return;
    const slot = slotFor(career, key);
    if (slot) update({ stat_slots: [...slots, slot] });
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={LABEL}>The statistics on the back</p>
          <button type="button" onClick={onAskCoach} disabled={asking} className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}>
            {asking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            Coach's picks
          </button>
        </div>
        <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">
          Pick up to four. Each one becomes a column on the back: every season, then the career line.
          Leave them empty and the front stays a clean collectible.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((index) => {
            const slot = slots[index];
            return (
              <div key={index} className="relative border border-border bg-secondary/40 px-2 py-2.5 text-center">
                {slot ? (
                  <>
                    <span className="block truncate text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      {slot.short}
                    </span>
                    <span className="num mt-0.5 block truncate text-base font-semibold">{slot.value}</span>
                    <button
                      type="button"
                      onClick={() => toggle(slot.key)}
                      aria-label={`Remove ${slot.label}`}
                      className="absolute right-0.5 top-0.5 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <span className="block py-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
                    Empty
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {coachNote ? <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{coachNote}</p> : null}
      </div>

      <div>
        <p className={LABEL}>Every statistic in the vault</p>
        {career.length ? (
          <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
            {career.map((entry) => {
              const active = slots.some((slot) => slot.key === entry.key);
              const favorite = favorites.includes(entry.key);
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => toggle(entry.key)}
                  className={cn(
                    "border px-2 py-1.5 text-left transition-colors",
                    active ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                  )}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                      {entry.metric?.short || entry.label}
                    </span>
                    {favorite ? <span className="text-[8px] uppercase text-accent">fav</span> : null}
                  </span>
                  <span className="num block truncate text-sm font-semibold">{entry.formatted}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            No statistics in the vault for this athlete yet. The card can still be made from their record and photos.
          </p>
        )}
      </div>
    </div>
  );
}