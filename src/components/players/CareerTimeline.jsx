export default function CareerTimeline({ entries = [] }) {
  if (!entries.length) {
    return (
      <p className="bg-secondary/50 px-5 py-7 text-center text-sm leading-relaxed text-muted-foreground">
        Season chapters write themselves as coaches vault the box scores — hang tight for the next
        page in the yearbook.
      </p>
    );
  }

  return (
    <ol className="relative border-l border-border pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative pb-6 last:pb-0">
          <span className="absolute -left-[23px] top-1.5 h-2 w-2 rounded-full bg-primary" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="num text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {entry.year || entry.season || "Season"}
            </span>
            {entry.year && entry.season ? (
              <span className="eyebrow text-muted-foreground/60">{entry.season}</span>
            ) : null}
          </div>
          <p className="mt-1 text-sm font-semibold leading-snug">
            {entry.teamName || "Club team"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {[entry.level, entry.games ? `${entry.games} games` : null, entry.source]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </li>
      ))}
    </ol>
  );
}