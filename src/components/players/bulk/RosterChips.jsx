import { Check, Plus, Users } from "lucide-react";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";

// Tap-to-tag roster chips. No typing, and the whole team is one tap away for
// dugout, celebration and team photos.
export default function RosterChips({ players, selected = [], onChange, loading, empty, actions = true }) {
  if (loading) {
    return <p className="text-[11px] text-muted-foreground">Loading the roster…</p>;
  }

  if (!players.length) {
    return (
      <p className="border border-dashed border-border bg-card/50 px-3 py-3 text-[11px] text-muted-foreground">
        {empty || "This team has no roster yet. Add players to the team and they show up here."}
      </p>
    );
  }

  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);

  const allSelected = players.every((player) => selected.includes(player.id));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {players.map((player) => {
          const on = selected.includes(player.id);
          return (
            <button
              key={player.id}
              type="button"
              onClick={() => toggle(player.id)}
              aria-pressed={on}
              className={cn(
                "flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                on
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-foreground/70 hover:border-accent"
              )}
            >
              {on ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 opacity-40" />}
              {player.name}
              {player.jersey_number ? (
                <span className="num text-[10px] opacity-60">#{player.jersey_number}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onChange(allSelected ? [] : players.map((player) => player.id))}
            className={cn(BTN.small, "inline-flex items-center gap-1.5")}
          >
            <Users className="h-3 w-3" />
            {allSelected ? "Clear the team" : "Select entire team"}
          </button>
          <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {selected.length} tagged
          </span>
        </div>
      ) : null}
    </div>
  );
}