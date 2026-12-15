import { Link } from "react-router-dom";
import { countdown, fmtDate, fmtTime, isToday } from "@/lib/format";
import { teamShortName } from "@/lib/selectors";

/**
 * Next game/practice for the selected kid's team — Eagle Red pulse on game day.
 */
export default function KidNextUp({ event, team, thisWeek = [] }) {
  if (!event && !thisWeek.length) {
    return (
      <section className="border-b border-border bg-secondary/40">
        <div className="shell py-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Next up
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Nothing on the calendar for this team yet — check the full schedule as coaches post
            practices and games.
          </p>
          <Link
            to="/schedule"
            className="mt-3 inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
          >
            Open schedule →
          </Link>
        </div>
      </section>
    );
  }

  const gameDay = event && isToday(event.start);
  const isGame = event && (event.type === "game" || event.type === "tournament");

  return (
    <section className="border-b border-border bg-background">
      <div className="shell py-6 sm:py-7">
        {event ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {event.type === "practice"
                    ? "Next practice"
                    : event.type === "tournament"
                      ? "Tournament"
                      : "Next game"}
                </p>
                {gameDay && isGame ? (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--destructive))]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[hsl(var(--destructive))]" />
                    Game day
                  </span>
                ) : gameDay ? (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--destructive))]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[hsl(var(--destructive))]" />
                    Today
                  </span>
                ) : countdown(event.start) ? (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {countdown(event.start)}
                  </span>
                ) : null}
              </div>
              <p className="display mt-2 text-2xl leading-none sm:text-3xl">{event.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {[
                  teamShortName(team),
                  fmtDate(event.start),
                  fmtTime(event.start),
                  event.location,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <Link
              to="/schedule"
              className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-accent"
            >
              Full schedule →
            </Link>
          </div>
        ) : null}

        {thisWeek.length > 1 ? (
          <ul className="mt-5 space-y-2 border-t border-border pt-4">
            {thisWeek.slice(0, 4).map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
              >
                <span className="font-medium">{item.title}</span>
                <span className="text-xs text-muted-foreground">
                  {[fmtDate(item.start), fmtTime(item.start)].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
