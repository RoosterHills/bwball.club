import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useFollows } from "@/hooks/useFollows";
import { useMembership } from "@/hooks/useMembership";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import PlayerAvatar from "@/components/players/PlayerAvatar";
import { statLine } from "@/lib/legacy";
import { nextEventFor, teamDisplayName } from "@/lib/selectors";
import { fmtDate } from "@/lib/format";

const latestLine = (stats, playerId) => {
  const rows = stats.filter((stat) => stat.player === playerId);
  if (!rows.length) return "";
  const [latest] = [...rows].sort((a, b) =>
    String(b.season_year || b.season || "").localeCompare(String(a.season_year || a.season || ""))
  );
  return statLine(latest.metrics, 3);
};

// The first thing a signed-in family sees: their own athletes and teams,
// before anything else on the homepage.
export default function MyClubBand() {
  const { user } = useMembership();
  const { followedPlayerIds, followedTeamIds } = useFollows();
  const { teams, sponsors, events } = useSiteData();
  const { items: players } = useCollection("Player", "sort_order");
  const { items: stats } = useCollection("PlayerStat", "-created_date");

  const myPlayers = followedPlayerIds
    .map((id) => players.find((player) => player.id === id))
    .filter(Boolean)
    .slice(0, 4);
  const myTeams = followedTeamIds
    .map((id) => teams.find((team) => team.id === id))
    .filter(Boolean)
    .slice(0, 3);

  const firstName = (user?.full_name || "").trim().split(" ")[0] || "there";
  const empty = !myPlayers.length && !myTeams.length;

  return (
    <section className="border-b border-border bg-primary text-primary-foreground">
      <div className="shell py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-accent">Welcome back</p>
            <h2 className="display mt-2 text-3xl leading-none sm:text-4xl">{firstName}</h2>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 border border-primary-foreground/25 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/80 transition-colors hover:border-accent hover:text-accent"
          >
            My club <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {empty ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-primary-foreground/15 px-4 py-4">
            <p className="text-sm text-primary-foreground/70">
              Follow the athletes and teams you care about and this page becomes yours.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/players"
                className="bg-accent px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-foreground"
              >
                Find athletes
              </Link>
              <Link
                to="/teams"
                className="border border-primary-foreground/25 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/80 hover:border-accent hover:text-accent"
              >
                Follow a team
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="eyebrow text-primary-foreground/50">My players</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {myPlayers.length ? (
                  myPlayers.map((player) => {
                    const team = teams.find((item) => item.id === player.team);
                    const line = latestLine(stats, player.id);
                    return (
                      <Link
                        key={player.id}
                        to={`/players/${player.id}`}
                        className="group flex items-center gap-3 border border-primary-foreground/15 px-3 py-2.5 transition-colors hover:border-accent/60"
                      >
                        <PlayerAvatar player={player} size="sm" showPrompt={false} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{player.name}</span>
                          <span className="num block truncate text-[11px] text-accent">
                            {line || [team?.age_group, team?.name].filter(Boolean).join(" ") || "Club athlete"}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary-foreground/30 group-hover:text-accent" />
                      </Link>
                    );
                  })
                ) : (
                  <Link
                    to="/players"
                    className="border border-dashed border-primary-foreground/20 px-3 py-4 text-xs text-primary-foreground/60 hover:border-accent hover:text-accent"
                  >
                    Follow an athlete →
                  </Link>
                )}
              </div>
            </div>

            <div>
              <p className="eyebrow text-primary-foreground/50">My teams</p>
              <div className="mt-3 space-y-2">
                {myTeams.length ? (
                  myTeams.map((team) => {
                    const nextEvent = nextEventFor(events, team.id);
                    return (
                      <Link
                        key={team.id}
                        to={`/teams/${team.id}`}
                        className="block border border-primary-foreground/15 px-3 py-2.5 transition-colors hover:border-accent/60"
                      >
                        <span className="block truncate text-sm font-semibold">
                          {[team.age_group, team.name].filter(Boolean).join(" ")}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-primary-foreground/50">
                          {nextEvent
                            ? `${nextEvent.title} · ${fmtDate(nextEvent.start)}`
                            : teamDisplayName(team, sponsors)}
                        </span>
                      </Link>
                    );
                  })
                ) : (
                  <Link
                    to="/teams"
                    className="block border border-dashed border-primary-foreground/20 px-3 py-4 text-xs text-primary-foreground/60 hover:border-accent hover:text-accent"
                  >
                    Follow a team →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}