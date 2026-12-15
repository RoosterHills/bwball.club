const KIND_LABEL = {
  joined: "Joined",
  season: "Season",
  tournament: "Tournament",
  championship: "Championship",
  award: "Award",
  achievement: "Achievement",
  milestone: "Milestone",
  graduation: "Graduation",
  alumni: "Alumni",
};

export default function PlayerTimeline({ entries = [] }) {
  if (!entries.length) {
    return (
      <p className="bg-secondary/50 px-5 py-7 text-center text-sm leading-relaxed text-muted-foreground">
        The story starts here — milestones the club adds will land on this timeline like yearbook
        captions.
      </p>
    );
  }

  return (
    <ol className="relative border-l border-border pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative pb-6 last:pb-0">
          <span className="absolute -left-[23px] top-1.5 h-2 w-2 rounded-full bg-accent" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-muted-foreground/70">
              {KIND_LABEL[entry.kind] || "Milestone"}
            </span>
            {entry.year ? (
              <span className="num text-[10px] uppercase tracking-widest text-muted-foreground/60">
                {entry.year}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm font-semibold leading-snug">{entry.title}</p>
          {entry.description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{entry.description}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}