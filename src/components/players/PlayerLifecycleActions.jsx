import { Loader2 } from "lucide-react";
import { LIFECYCLE_OPTIONS, isInactiveStatus, rawStatus, stageOf } from "@/lib/playerStatus";
import { cn } from "@/lib/utils";

const TONE = {
  active: "border-emerald-600/40 text-emerald-800",
  alumni: "border-purple-500/40 text-purple-800",
  retired: "border-amber-600/40 text-amber-800",
  inactive: "border-border text-muted-foreground",
};

/**
 * Four program statuses. Inactive covers legacy "archived" rows.
 * The Active button reads Restore to Active when the player is off the roster.
 */
export default function PlayerLifecycleActions({ player, busy = false, onChange, compact = false }) {
  const current = stageOf(player);
  const stored = rawStatus(player);
  const parked = isInactiveStatus(stored);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {LIFECYCLE_OPTIONS.map((option) => {
        const selected = current === option.key;
        const label =
          option.key === "active" && parked && !selected ? "Restore to Active" : option.label;
        return (
          <button
            key={option.key}
            type="button"
            disabled={busy || selected}
            onClick={(event) => {
              event.preventDefault();
              if (!selected) onChange?.(player, option.key);
            }}
            className={cn(
              "border font-semibold uppercase tracking-[0.12em] disabled:cursor-default",
              compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-[10px]",
              selected
                ? cn(TONE[option.key], "bg-secondary")
                : "border-border bg-background text-foreground/70 hover:border-accent hover:text-accent"
            )}
          >
            {label}
          </button>
        );
      })}
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" /> : null}
    </div>
  );
}
