import { fmtDate } from "@/lib/format";
import PlayerAvatar from "@/components/players/PlayerAvatar";

export default function AthleteCard({ player, team, sportName, nextEvent }) {
  const teamLine = [team?.age_group, team?.name].filter(Boolean).join(" ");

  return (
    <div className="border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <PlayerAvatar player={player} size="sm" linkTo={`/players/${player.id}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{player.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {[teamLine, sportName].filter(Boolean).join(" · ") || "Team placement pending"}
          </p>
        </div>
        {player.jersey_number ? (
          <span className="num shrink-0 text-lg font-semibold text-foreground/20">
            #{player.jersey_number}
          </span>
        ) : null}
      </div>

      {player.positions ? (
        <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {player.positions}
        </p>
      ) : null}

      <div className="mt-3 border-t border-border/70 pt-3 text-xs">
        {nextEvent ? (
          <>
            <span className="eyebrow text-muted-foreground">Next up</span>
            <p className="mt-1 font-medium leading-snug">
              {nextEvent.title} · {fmtDate(nextEvent.start)}
            </p>
          </>
        ) : (
          <span className="text-muted-foreground">No events scheduled yet</span>
        )}
      </div>
    </div>
  );
}