import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import FollowButton from "@/components/players/FollowButton";
import { buildLeaderboards } from "@/lib/leaderboards";
import { fmtDate } from "@/lib/format";
import { nextEventFor, teamDisplayName, teamPath } from "@/lib/selectors";

const recordOf = (team) =>
  [team.wins || 0, team.losses || 0, team.ties || 0].filter((value, index) => index < 2 || value > 0).join("-");

export default function MyTeams({
  teams = [],
  sponsors = [],
  events = [],
  stats = [],
  title = "My teams",
  className = "",
}) {
  const leaders = useMemo(() => {
    const map = {};
    teams.forEach((team) => {
      const board = buildLeaderboards(
        stats.filter((stat) => stat.team === team.id),
        1
      )[0];
      map[team.id] = board?.entries?.[0] || null;
    });
    return map;
  }, [teams, stats]);

  return (
    <section className={className}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
        <h2 className="display text-2xl">{title}</h2>
        <Link
          to="/teams"
          className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
        >
          All teams
        </Link>
      </div>

      {teams.length ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {teams.map((team) => {
            const nextEvent = nextEventFor(events, team.id);
            const leader = leaders[team.id];
            return (
              <article key={team.id} className="border border-border bg-card p-4">
                <Link
                  to={teamPath(team)}
                  className="group flex items-start justify-between gap-2 hover:text-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold leading-tight">
                      {[team.age_group, team.name].filter(Boolean).join(" ")}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      {teamDisplayName(team, sponsors)}
                    </span>
                  </span>
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/50 group-hover:text-accent" />
                </Link>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 pt-3 text-[11px]">
                  <span className="num font-semibold">{recordOf(team)}</span>
                  <span className="text-muted-foreground">
                    {nextEvent ? `${nextEvent.title} · ${fmtDate(nextEvent.start)}` : "No games scheduled"}
                  </span>
                </div>

                {leader ? (
                  <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                    Leader · {leader.name} {leader.formatted}
                  </p>
                ) : null}

                <div className="mt-3">
                  <FollowButton
                    entity="TeamFollow"
                    field="team"
                    targetId={team.id}
                    targetName={[team.age_group, team.name].filter(Boolean).join(" ")}
                    className="w-full"
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 border border-dashed border-border bg-card/60 px-5 py-8 text-center">
          <p className="text-sm font-semibold">No teams followed yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted-foreground">
            Follow a team to keep its record, leaders, schedule and photos in one place.
          </p>
          <Link
            to="/teams"
            className="mt-4 inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
          >
            Browse teams <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </section>
  );
}