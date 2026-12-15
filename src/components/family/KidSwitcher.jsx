import { cn } from "@/lib/utils";

/** Thumb-friendly athlete pills for multi-kid families. */
export default function KidSwitcher({ athletes = [], selectedId, onSelect }) {
  if (athletes.length < 2) return null;

  return (
    <div
      role="tablist"
      aria-label="Your athletes"
      className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
    >
      {athletes.map((player) => {
        const active = player.id === selectedId;
        const label = player.preferred_name || String(player.name || "").split(/\s+/)[0] || "Athlete";
        return (
          <button
            key={player.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(player.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
              active
                ? "border-accent bg-accent text-accent-foreground"
                : "border-primary-foreground/25 bg-primary-foreground/5 text-primary-foreground/75 hover:border-accent hover:text-accent"
            )}
          >
            {label}
            {player.jersey_number ? (
              <span className={cn("ml-1.5", active ? "opacity-80" : "opacity-50")}>
                #{player.jersey_number}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
