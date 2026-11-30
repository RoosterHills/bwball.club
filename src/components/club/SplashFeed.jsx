import { Link } from "react-router-dom";
import { useSiteData, useCollection } from "@/hooks/useSiteData";
import { upcomingEvents, seasonsTogether, teamNameMap, teamPath } from "@/lib/selectors";
import { fmtDate, fmtTime } from "@/lib/format";
import { SPORTS } from "@/lib/sportThemes";

const accentFor = (slug) => SPORTS[slug]?.accent || "#C9A227";

// The living band under the splash: what is happening in the club right now.
export default function SplashFeed() {
  const { teams, sports, events, announcements } = useSiteData();
  const { items: registrations } = useCollection("Registration", "event_date");
  const { items: stories } = useCollection("Story", "-story_date");

  const sportOf = (teamId) => {
    const team = teams.find((item) => item.id === teamId);
    const sport = sports.find((item) => item.id === team?.sport);
    return String(sport?.slug || "").toLowerCase();
  };
  const names = teamNameMap(teams);
  const upcoming = upcomingEvents(events);
  const cards = [];

  const nextPractice = upcoming.find((event) => event.type === "practice");
  if (nextPractice) {
    cards.push({
      key: "practice",
      label: "Upcoming practice",
      title: nextPractice.title,
      meta: `${fmtDate(nextPractice.start)} · ${fmtTime(nextPractice.start)}`,
      to: "/schedule",
      accent: accentFor(sportOf(nextPractice.team)),
    });
  }

  const nextGame = upcoming.find((event) => event.type === "game" || event.type === "tournament");
  if (nextGame) {
    cards.push({
      key: "game",
      label: nextGame.type === "tournament" ? "Tournament weekend" : "Next game",
      title: nextGame.title,
      meta: `${fmtDate(nextGame.start)} · ${fmtTime(nextGame.start)}`,
      to: "/schedule",
      accent: accentFor(sportOf(nextGame.team)),
    });
  }

  const enrollment = registrations
    .filter((item) => item.status === "open" && item.event_date)
    .sort((a, b) => new Date(a.event_date) - new Date(b.event_date))[0];
  if (enrollment) {
    cards.push({
      key: "enrollment",
      label: "Enrollment deadline",
      title: enrollment.title,
      meta: fmtDate(enrollment.event_date),
      to: "/enrollment",
      accent: "#C9A227",
    });
  }

  const achievement = stories.find(
    (story) => story.published !== false && (story.kind === "championship" || story.kind === "award")
  );
  if (achievement) {
    cards.push({
      key: "achievement",
      label: achievement.kind === "award" ? "Recent achievement" : "Championship moment",
      title: achievement.title,
      meta: achievement.summary || "Club history",
      to: "/stories",
      accent: "#C9A227",
    });
  }

  const chapter = teams
    .map((team) => ({ team, together: seasonsTogether(team) }))
    .filter((entry) => entry.together)
    .sort((a, b) => b.together.season - a.together.season)[0];
  if (chapter) {
    cards.push({
      key: "chapter",
      label: `Season ${chapter.together.season} together`,
      title: "This crew. This chapter.",
      meta: `Building since ${chapter.together.since}`,
      to: teamPath(chapter.team),
      accent: accentFor(
        String(
          sports.find((item) => item.id === chapter.team.sport)?.slug || ""
        ).toLowerCase()
      ),
    });
  }

  const update = [...announcements].sort(
    (a, b) =>
      new Date(b.publish_date || b.created_date || 0) -
      new Date(a.publish_date || a.created_date || 0)
  )[0];
  if (update) {
    cards.push({
      key: "update",
      label: "Club update",
      title: update.title,
      meta: update.team ? names[update.team] : "Club-wide",
      to: "/news",
      accent: "#C9A227",
    });
  }

  if (!cards.length) return null;

  return (
    <div className="border-b border-border bg-card">
      <div className="shell py-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-muted-foreground">Live from the club</p>
          <span className="hidden items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            Updated now
          </span>
        </div>

        <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
          {cards.slice(0, 6).map((card, index) => (
            <Link
              key={card.key}
              to={card.to}
              className="rise group w-[248px] shrink-0 snap-start border border-border bg-background p-4 transition-colors hover:border-accent"
              style={{
                "--rise-delay": `${index * 60}ms`,
                borderTopWidth: "2px",
                borderTopColor: card.accent,
              }}
            >
              <p className="eyebrow" style={{ color: card.accent }}>
                {card.label}
              </p>
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{card.title}</p>
              <p className="mt-1.5 truncate text-[11px] text-muted-foreground">{card.meta}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}