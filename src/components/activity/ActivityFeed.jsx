import { Link } from "react-router-dom";
import { ACTIVITY_LABEL } from "@/lib/activity";

export default function ActivityFeed({ events = [], empty = "Nothing has happened yet." }) {
  if (!events.length) {
    return (
      <p className="border border-dashed border-border bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
        {empty}
      </p>
    );
  }

  return (
    <ol className="border border-border bg-card">
      {events.map((event) => (
        <li
          key={event.id}
          className="flex items-start gap-3 border-b border-border/60 px-4 py-3 last:border-0"
        >
          <span className="eyebrow mt-1 w-16 shrink-0 text-accent">
            {ACTIVITY_LABEL[event.kind] || "Club"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium leading-snug">
              {event.player && event.kind !== "profile" ? (
                <Link to={`/players/${event.player}`} className="hover:text-accent">
                  {event.title}
                </Link>
              ) : event.player ? (
                <Link to={`/players/${event.player}`} className="hover:text-accent">
                  {event.title}
                </Link>
              ) : event.to ? (
                <Link to={event.to} className="hover:text-accent">
                  {event.title}
                </Link>
              ) : (
                event.title
              )}
            </span>
            {event.detail ? (
              <span className="mt-0.5 block text-xs text-muted-foreground">{event.detail}</span>
            ) : null}
          </span>
          <span className="shrink-0 pt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
            {event.when}
          </span>
        </li>
      ))}
    </ol>
  );
}