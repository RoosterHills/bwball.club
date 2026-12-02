import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PlayerAvatar from "@/components/players/PlayerAvatar";
import FollowButton from "@/components/players/FollowButton";
import { fmtDate } from "@/lib/format";
import { statLine } from "@/lib/legacy";
import { nextEventFor } from "@/lib/selectors";
import { byStage } from "@/lib/playerStatus";

const latestLine = (stats, playerId) => {
  const rows = stats.filter((stat) => stat.player === playerId);
  if (!rows.length) return "";
  const [latest] = [...rows].sort((a, b) =>
    String(b.season_year || b.season || "").localeCompare(String(a.season_year || a.season || ""))
  );
  return statLine(latest.metrics, 3);
};

export default function MyPlayers({
  players = [],
  teams = [],
  stats = [],
  events = [],
  title = "My players",
  emptyLabel = "Follow an athlete and their season, photos and milestones show up here.",
  onBrowse = "/players",
  className = "",
}) {
  // Active athletes lead, then retired, then alumni.
  const ordered = [...players].sort(byStage);

  return (
    <section className={className}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
        <h2 className="display text-2xl">{title}</h2>
        <Link
          to={onBrowse}
          className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
        >
          Browse players
        </Link>
      </div>

      {ordered.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ordered.map((player) => {
            const team = teams.find((item) => item.id === player.team);
            const teamLine = [team?.age_group, team?.name].filter(Boolean).join(" ");
            const line = latestLine(stats, player.id);
            const nextEvent = nextEventFor(events, player.team);
            return (
              <article key={player.id} className="border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <PlayerAvatar player={player} size="md" linkTo={`/players/${player.id}`} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/players/${player.id}`}
                      className="block truncate text-sm font-semibold leading-tight hover:text-accent"
                    >
                      {player.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[teamLine, player.positions].filter(Boolean).join(" · ") || "Team placement pending"}
                    </p>
                    {line ? <p className="num mt-1.5 truncate text-[11px] text-accent">{line}</p> : null}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <span className="min-w-0 truncate text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {nextEvent ? `${nextEvent.title} · ${fmtDate(nextEvent.start)}` : "No events scheduled"}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/players/${player.id}?tab=cards`}
                      className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-accent"
                    >
                      Cards
                    </Link>
                    <FollowButton
                      targetId={player.id}
                      targetName={player.name}
                      extra={{ team: player.team || "" }}
                      className="shrink-0"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 border border-dashed border-border bg-card/60 px-5 py-8 text-center">
          <p className="text-sm font-semibold">No players followed yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted-foreground">{emptyLabel}</p>
          <Link
            to={onBrowse}
            className="mt-4 inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
          >
            Find athletes <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </section>
  );
}