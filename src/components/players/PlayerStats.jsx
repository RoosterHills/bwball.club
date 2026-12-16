import StatTip from "@/components/stats/StatTip";
import {
  buildCareer,
  categoryFor,
  categoryHasData,
  formatMetricValue,
  STAT_CATEGORIES,
  statEntries,
} from "@/lib/stats";

const ordinal = (n) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] || "th"}`;
};

const rankNote = (rank) => {
  if (!rank) return null;
  if (rank.rank === 1) return "Team best";
  return `${ordinal(rank.rank)} of ${rank.of} on team`;
};

export default function PlayerStats({ stats = [], teamName, ranks = {} }) {
  if (!stats.length) {
    return (
      <p className="border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
        Season statistics will be added here as historical records are uploaded.
      </p>
    );
  }

  // Empty categories stay off the profile: a non-pitcher never sees an ERA row.
  const career =
    stats.length > 1 ? buildCareer(stats).filter((entry) => Number(entry.value) !== 0) : [];

  return (
    <div className="space-y-5">
      {career.length ? (
        <div className="border border-primary bg-primary p-4 text-primary-foreground">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="eyebrow text-accent">Career totals</p>
            <p className="text-[10px] uppercase tracking-[0.12em] text-primary-foreground/50">
              {stats.length} seasons
            </p>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
            {career.map((entry) => (
              <div key={entry.key}>
                <dt className="text-[10px] uppercase tracking-[0.1em] text-primary-foreground/60">
                  <StatTip
                    statKey={entry.key}
                    category={entry.category || categoryFor(entry.key)}
                    mode="friendly"
                    className="text-[10px] uppercase tracking-[0.1em] text-primary-foreground/60"
                  />
                </dt>
                <dd className="num mt-1 text-lg font-semibold leading-none">{entry.formatted}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {stats.map((stat) => {
        const metrics = statEntries(stat);
        const seasonRanks = ranks[stat.season || ""] || {};
        const groups = STAT_CATEGORIES.map((category) => ({
          ...category,
          entries: metrics.filter(
            (entry) => (entry.category || categoryFor(entry.key)) === category.key
          ),
        })).filter((group) => group.entries.length && categoryHasData(group.entries));

        return (
          <div key={stat.id} className="border border-border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">
                {[stat.season, stat.level].filter(Boolean).join(" · ") || "Season"}
              </p>
              <p className="eyebrow text-muted-foreground/70">
                {[
                  stat.team_name || teamName?.(stat.team),
                  stat.games ? `${stat.games} games` : null,
                  stat.source,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {groups.length ? (
              <div className="mt-3 space-y-4">
                {groups.map((group) => (
                  <div key={group.key}>
                    <p className="eyebrow text-muted-foreground/60">{group.label}</p>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
                      {group.entries.map((entry) => {
                        const rank = seasonRanks[entry.key];
                        return (
                          <div key={`${stat.id}-${entry.key}`}>
                            <dt className="text-[10px] font-medium uppercase leading-tight tracking-[0.1em] text-muted-foreground">
                              <StatTip
                                statKey={entry.key}
                                category={entry.category || group.key}
                                mode="friendly"
                                className="text-[10px] font-medium uppercase leading-tight tracking-[0.1em] text-muted-foreground"
                              />
                            </dt>
                            <dd className="num mt-1 text-lg font-semibold leading-none">
                              {formatMetricValue(entry)}
                            </dd>
                            {rank ? (
                              <dd
                                className={
                                  rank.rank === 1
                                    ? "mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-accent"
                                    : "mt-1 text-[9px] uppercase tracking-[0.1em] text-muted-foreground/70"
                                }
                              >
                                {rankNote(rank)}
                              </dd>
                            ) : null}
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                ))}
              </div>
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