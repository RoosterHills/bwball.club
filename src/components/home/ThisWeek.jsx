import { Link } from "react-router-dom";
import EventRow from "@/components/site/EventRow";
import { eventsInWindow, teamNameMap } from "@/lib/selectors";

/** Quiet calendar strip — atmosphere, not a dashboard with checklist cards. */
export default function ThisWeek({ events = [], teams = [] }) {
  const window = eventsInWindow(events, 7);
  const names = teamNameMap(teams);

  return (
    <section className="border-y border-border bg-secondary/35">
      <div className="shell py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              This week
            </p>
            <h2 className="display mt-2 text-3xl leading-none sm:text-4xl">On the calendar</h2>
          </div>
          <Link
            to="/schedule"
            className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-accent"
          >
            Full schedule →
          </Link>
        </div>

        {window.length ? (
          <div className="mt-8 divide-y divide-border border-y border-border">
            {window.slice(0, 5).map((event) => (
              <EventRow key={event.id} event={event} teamName={names[event.team]} />
            ))}
          </div>
        ) : (
          <p className="mt-8 bg-background/60 px-5 py-10 text-center text-sm leading-relaxed text-muted-foreground">
            Quiet week on the public calendar — check back as practices and games get posted.
          </p>
        )}
      </div>
    </section>
  );
}
