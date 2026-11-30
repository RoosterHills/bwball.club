import { statLines } from "@/lib/legacy";

export default function PlayerStats({ stats = [], teamName }) {
  if (!stats.length) {
    return (
      <p className="border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
        Season statistics will be added here as historical records are uploaded.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {stats.map((stat) => {
        const lines = statLines(stat.metrics);
        return (
          <div key={stat.id} className="border border-border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">
                {[stat.season, stat.level].filter(Boolean).join(" · ") || "Season"}
              </p>
              <p className="eyebrow text-muted-foreground/70">
                {[teamName?.(stat.team), stat.games ? `${stat.games} games` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {lines.length ? (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
                {lines.map((line, i) => (
                  <div key={`${stat.id}-${i}`}>
                    <dt className="eyebrow text-muted-foreground/70">{line.label || "—"}</dt>
                    <dd className="num mt-1 text-lg font-semibold leading-none">{line.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {stat.notes ? (
              <p className="mt-3 border-t border-border/70 pt-3 text-xs leading-relaxed text-muted-foreground">
                {stat.notes}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}