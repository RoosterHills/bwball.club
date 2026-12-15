import { Link } from "react-router-dom";
import { useSiteData, useCollection } from "@/hooks/useSiteData";
import { upcomingEvents, teamNameMap } from "@/lib/selectors";
import { fmtDate, fmtTime } from "@/lib/format";

/**
 * One quiet pulse under the hero — next game / practice / update —
 * not a carousel of admin cards.
 */
export default function ClubPulse() {
  const { teams, events, announcements } = useSiteData();
  const { items: stories } = useCollection("Story", "-story_date");
  const names = teamNameMap(teams);
  const upcoming = upcomingEvents(events);

  const nextGame = upcoming.find((e) => e.type === "game" || e.type === "tournament");
  const nextPractice = upcoming.find((e) => e.type === "practice");
  const update = [...announcements].sort(
    (a, b) =>
      new Date(b.publish_date || b.created_date || 0) -
      new Date(a.publish_date || a.created_date || 0)
  )[0];
  const achievement = stories.find(
    (s) => s.published !== false && (s.kind === "championship" || s.kind === "award")
  );

  const beat =
    (nextGame && {
      label: nextGame.type === "tournament" ? "Tournament" : "Next game",
      title: nextGame.title,
      meta: [fmtDate(nextGame.start), fmtTime(nextGame.start), names[nextGame.team]]
        .filter(Boolean)
        .join(" · "),
      to: "/schedule",
    }) ||
    (nextPractice && {
      label: "Practice",
      title: nextPractice.title,
      meta: [fmtDate(nextPractice.start), fmtTime(nextPractice.start)].filter(Boolean).join(" · "),
      to: "/schedule",
    }) ||
    (update && {
      label: "Club update",
      title: update.title,
      meta: update.team ? names[update.team] : "Club-wide",
      to: "/news",
    }) ||
    (achievement && {
      label: achievement.kind === "award" ? "Achievement" : "Championship",
      title: achievement.title,
      meta: "Club history",
      to: "/stories",
    });

  if (!beat) return null;

  return (
    <section className="border-b border-border bg-background">
      <div className="shell flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            {beat.label}
          </p>
          <p className="mt-1 truncate text-base font-semibold leading-snug sm:text-lg">
            {beat.title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{beat.meta}</p>
        </div>
        <Link
          to={beat.to}
          className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-accent"
        >
          See more →
        </Link>
      </div>
    </section>
  );
}
