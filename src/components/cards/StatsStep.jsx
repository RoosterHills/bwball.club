import { Loader2, Sparkles, X } from "lucide-react";
import StatTip from "@/components/stats/StatTip";
import { slotFor } from "@/lib/cardStats";
import { formatStatLabel } from "@/lib/stats";
import { BTN, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const CHIP = "border px-2.5 py-1.5 text-left transition-colors";
const ON = "border-accent bg-accent/10 text-accent";
const OFF = "border-border text-foreground/65 hover:border-accent";

export default function StatsStep({
  draft,
  update,
  career = [],
  favorites = [],
  onAskCoach,
  asking,
  coachNote,
  seasonChoices = [],
  selectedSeasons = [],
  onSeasons,
  singleSeason = false,
}) {
  const slots = draft.stat_slots || [];
  const picked = new Set(selectedSeasons);
  const allSeasons = picked.size === 0;

  const toggleStat = (key) => {
    const exists = slots.some((slot) => slot.key === key);
    if (exists) {
      update({ stat_slots: slots.filter((slot) => slot.key !== key) });
      return;
    }
    if (slots.length >= 4) return;
    const slot = slotFor(career, key);
    if (slot) update({ stat_slots: [...slots, slot] });
  };

  // A season card prints exactly one season. Other cards add or remove seasons,
  // and the list keeps its newest-first order.
  const toggleSeason = (key) => {
    if (singleSeason) {
      onSeasons([key]);
      return;
    }
    const next = new Set(picked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onSeasons(seasonChoices.map((option) => option.key).filter((item) => next.has(item)));
  };

  const seasonSummary = !seasonChoices.length
    ? ""
    : allSeasons
      ? `All ${seasonChoices.length} seasons`
      : `${picked.size} of ${seasonChoices.length} seasons`;

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={LABEL}>Seasons on the back</p>
          {seasonSummary ? (
            <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{seasonSummary}</span>
          ) : null}
        </div>
        {seasonChoices.length ? (
          <>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {singleSeason ? null : (
                <button type="button" onClick={() => onSeasons([])} className={cn(CHIP, "text-[11px]", allSeasons ? ON : OFF)}>
                  All seasons
                </button>
              )}
              {seasonChoices.map((option) => {
                const active = picked.has(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => toggleSeason(option.key)}
                    className={cn(CHIP, "text-[11px]", active ? ON : OFF)}
                  >
                    <span className="block font-semibold leading-tight">{option.label}</span>
                    {option.teams[0] ? (
                      <span className="block text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                        {option.teams[0]}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              {singleSeason
                ? "A season card prints one season. Tap the season to lock the card to it."
                : "Tap seasons to add or remove them. The back, the career line and the front stats use only the seasons you pick."}
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            No seasons in the vault for this athlete yet. The card will print the career as it stands.
          </p>
        )}
      </div>

      <div>
        <p className={LABEL}>Front of card</p>
        <button
          type="button"
          onClick={() => update({ show_front_stats: !draft.show_front_stats })}
          className={cn(CHIP, "w-full text-[12px]", draft.show_front_stats ? ON : OFF)}
        >
          {draft.show_front_stats
            ? "On: three key stats across the bottom of the front"
            : "Off: the front stays clean. Tap to show three key stats"}
        </button>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          The front shows the first three statistics chosen below. Recruiting cards always print their numbers.
        </p>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={LABEL}>The statistics on the back</p>
          <button type="button" onClick={onAskCoach} disabled={asking} className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}>
            {asking ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            Coach's picks
          </button>
        </div>
        <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">
          Pick up to four. Each one becomes a column on the back: every chosen season, then the career line.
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
                      {formatStatLabel(slot.key, "short")}
                    </span>
                    <span className="num mt-0.5 block truncate text-base font-semibold">{slot.value}</span>
                    <button
                      type="button"
                      onClick={() => toggleStat(slot.key)}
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
                  onClick={() => toggleStat(entry.key)}
                  className={cn(
                    "border px-2 py-1.5 text-left transition-colors",
                    active ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                  )}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span
                      className="min-w-0 truncate text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <StatTip
                        statKey={entry.key}
                        mode="friendly"
                        className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
                      >
                        {formatStatLabel(entry.key, "short")}
                      </StatTip>
                    </span>
                    {favorite ? <span className="text-[8px] uppercase text-accent">fav</span> : null}
                  </span>
                  <span className="block truncate text-[11px] leading-tight text-muted-foreground/80">
                    {formatStatLabel(entry.key, "friendly")}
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
