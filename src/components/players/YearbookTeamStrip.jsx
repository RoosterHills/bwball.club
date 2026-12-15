import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { fmtDate, fmtTime } from "@/lib/format";
import { teamPath, teamShortName } from "@/lib/selectors";

export default function YearbookTeamStrip({ player, team, nextEvent, teamLabel }) {
  if (!team && !nextEvent) return null;

  const hub = team ? teamPath(team) : null;
  const label = teamLabel || teamShortName(team) || "Team hub";

  return (
    <section className="border-y border-border bg-secondary/40">
      <div className="shell flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Team &amp; next up
          </p>
          <p className="display mt-1 text-2xl leading-none">{label}</p>
          {nextEvent ? (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{nextEvent.title}</span>
              {" · "}
              {[fmtDate(nextEvent.start), fmtTime(nextEvent.start)].filter(Boolean).join(" · ")}
              {nextEvent.location ? ` · ${nextEvent.location}` : ""}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Nothing on the public calendar yet — check back as the season fills in.
            </p>
          )}
        </div>
        {hub ? (
          <Link
            to={hub}
            className="inline-flex shrink-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent transition-colors hover:text-foreground"
          >
            Open team hub <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}
