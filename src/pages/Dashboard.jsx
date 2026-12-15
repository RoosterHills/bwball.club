import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useMembership, ACCESS_LABELS, STATUS_LABELS } from "@/hooks/useMembership";
import { useSiteData, useCollection } from "@/hooks/useSiteData";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useViewAs } from "@/hooks/useViewAs";
import { useFollows } from "@/hooks/useFollows";
import ClubWatermarks from "@/components/sport/ClubWatermarks";
import ClubMemories from "@/components/club/ClubMemories";
import { nextEventFor, teamNameMap, teamPath, upcomingEvents } from "@/lib/selectors";
import { SPORT_LIST, SPORTS } from "@/lib/sportThemes";
import { LoadingBlock } from "@/components/site/Loading";
import AthleteCard from "@/components/dashboard/AthleteCard";
import MyPlayers from "@/components/dashboard/MyPlayers";
import MyTeams from "@/components/dashboard/MyTeams";
import QuickTiles from "@/components/dashboard/QuickTiles";
import SportSpotlight from "@/components/dashboard/SportSpotlight";
import EventRow from "@/components/site/EventRow";
import { filterVisiblePlayers } from "@/lib/playerVisibility";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

export default function Dashboard() {
  const { user, isAdmin, isApproved, status, level, linkedTeams } = useMembership();
  const { teams, sports, sponsors, events, announcements, loading } = useSiteData();
  const { settings } = useSiteContent();
  const { items: players } = useCollection("Player", "sort_order");
  const { items: stats } = useCollection("PlayerStat", "-created_date");
  const { viewAs } = useViewAs();
  const { followedPlayerIds, followedTeamIds } = useFollows();
  const [linkedAthletes, setLinkedAthletes] = useState([]);

  useEffect(() => {
    let alive = true;
    if (!isApproved) {
      setLinkedAthletes([]);
      return undefined;
    }
    base44.functions
      .invoke("playerPrivacy", { action: "my_athletes" })
      .then((res) => {
        if (!alive) return;
        setLinkedAthletes(Array.isArray(res.data?.athletes) ? res.data.athletes : []);
      })
      .catch(() => alive && setLinkedAthletes([]));
    return () => {
      alive = false;
    };
  }, [isApproved, user?.email]);

  // An administrator previewing a family perspective sees that program only.
  const previewSport =
    isAdmin && (viewAs === "basketball" || viewAs === "baseball") ? viewAs : null;
  const spotlights = previewSport
    ? [SPORTS[previewSport]]
    : [SPORTS.basketball, SPORTS.baseball];
  const sportLinks = previewSport
    ? SPORT_LIST.filter((sport) => sport.slug === previewSport)
    : SPORT_LIST;

  const visiblePlayers = filterVisiblePlayers(players, { isStaff: isAdmin });
  const athletes =
    linkedAthletes.length > 0
      ? linkedAthletes
      : visiblePlayers.filter((player) => linkedTeams.includes(player.team));

  const myTeamIds = [
    ...new Set([...linkedTeams, ...athletes.map((player) => player.team).filter(Boolean)]),
  ];
  const myTeams = teams.filter((team) => myTeamIds.includes(team.id));
  const followedPlayers = followedPlayerIds
    .map((id) => visiblePlayers.find((player) => player.id === id))
    .filter(Boolean);
  const followedTeams = followedTeamIds
    .map((id) => teams.find((team) => team.id === id))
    .filter(Boolean);
  const names = teamNameMap(teams);
  const sportName = (id) => sports.find((sport) => sport.id === id)?.name || "";

  const teamEvents = upcomingEvents(events.filter((event) => myTeamIds.includes(event.team)));
  const nextEvents = teamEvents.length
    ? teamEvents.slice(0, 5)
    : upcomingEvents(events).slice(0, 4);

  const nextForSport = (slug) => {
    const record = sports.find((item) => String(item.slug || "").toLowerCase() === slug);
    const ids = new Set(teams.filter((team) => team.sport === record?.id).map((team) => team.id));
    return upcomingEvents(events.filter((event) => ids.has(event.team)))[0] || null;
  };

  const updates = [...announcements]
    .filter((item) => !item.team || myTeamIds.includes(item.team))
    .sort(
      (a, b) =>
        new Date(b.publish_date || b.created_date || 0) -
        new Date(a.publish_date || a.created_date || 0)
    )
    .slice(0, 4);

  const firstName = (user?.full_name || "").trim().split(" ")[0] || "there";
  const primaryTeam = myTeams[0];

  if (loading) return <LoadingBlock label="Loading your club" />;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="stitch absolute inset-0 opacity-40" aria-hidden="true" />
        <ClubWatermarks opacity={0.13} />
        <div className="shell relative flex flex-wrap items-end justify-between gap-6 py-10 sm:py-12">
          <div>
            <p className="eyebrow text-accent">{settings?.dashboard_eyebrow || "My club"}</p>
            <h1 className="display mt-3 text-4xl leading-[0.95] sm:text-5xl">
              {greeting()}, {firstName}
            </h1>
            <p className="mt-3 max-w-lg text-sm text-primary-foreground/60">
              {primaryTeam
                ? `${[primaryTeam.age_group, primaryTeam.name].filter(Boolean).join(" ")} · ${sportName(primaryTeam.sport) || "Big Walnut Ball Club"}`
                : settings?.dashboard_no_team ||
                  "Welcome to Big Walnut Ball Club. Link your athletes to personalize this page."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[3px] border border-primary-foreground/25 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/70">
              {ACCESS_LABELS[level] || "Member"}
            </span>
            <span className="rounded-[3px] border border-accent/40 bg-accent/10 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
              {STATUS_LABELS[status] || "Member"}
            </span>
            {isAdmin ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 bg-accent px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-foreground"
              >
                Command center <ArrowRight className="h-3 w-3" />
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="shell grid gap-8 py-8 lg:grid-cols-[1.6fr_1fr] lg:py-10">
        <div className="min-w-0 space-y-8">
          {!isApproved ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-accent/40 bg-accent/[0.08] px-4 py-3.5">
              <p className="text-xs text-foreground/80">
                <ShieldCheck className="mr-2 inline h-3.5 w-3.5 text-accent" />
                Your membership is {STATUS_LABELS[status]?.toLowerCase() || "pending"}. Team content
                unlocks once an administrator approves your account.
              </p>
              <Link
                to="/membership"
                className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
              >
                My access →
              </Link>
            </div>
          ) : null}

          <section>
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
              <h2 className="display text-2xl">Your athletes</h2>
              <Link
                to="/membership"
                className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
              >
                Manage links
              </Link>
            </div>
            {athletes.length ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {athletes.map((player) => {
                  const team = teams.find((item) => item.id === player.team);
                  return (
                    <AthleteCard
                      key={player.id}
                      player={player}
                      team={team}
                      sportName={sportName(team?.sport)}
                      nextEvent={nextEventFor(events, player.team)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 border border-dashed border-border bg-card/60 px-5 py-8 text-center">
                <p className="text-sm font-semibold">No athletes linked yet</p>
                <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted-foreground">
                  {settings?.dashboard_no_athletes ||
                    "Add your players when you request membership and their team, schedule, and updates will appear here."}
                </p>
                <Link
                  to="/membership"
                  className="mt-4 inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
                >
                  Link my athletes <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </section>

          <MyPlayers
            players={followedPlayers}
            teams={teams}
            stats={stats}
            events={events}
            emptyLabel="Follow any athlete in the club and their season, photos and milestones collect here."
          />

          {myTeams.length ? (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
                <h2 className="display text-2xl">Your teams</h2>
                <Link
                  to="/members"
                  className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
                >
                  Member area
                </Link>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {myTeams.map((team) => (
                  <Link
                    key={team.id}
                    to={teamPath(team)}
                    className="group flex items-center justify-between gap-3 border border-border bg-card px-4 py-3 transition-colors hover:border-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {[team.age_group, team.name].filter(Boolean).join(" ")}
                      </span>
                      <span className="mt-0.5 block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {sportName(team.sport) || "Big Walnut Ball Club"}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 group-hover:text-accent" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <MyTeams teams={followedTeams} sponsors={sponsors} events={events} stats={stats} />

          <section>
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
              <h2 className="display text-2xl">Next up</h2>
              <Link
                to="/schedule"
                className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
              >
                Full schedule
              </Link>
            </div>
            <div className="mt-4 border border-border bg-card px-5">
              {nextEvents.length ? (
                nextEvents.map((event) => (
                  <EventRow key={event.id} event={event} teamName={names[event.team]} />
                ))
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Nothing on the calendar yet.
                </p>
              )}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
              <h2 className="display text-2xl">
                {settings?.dashboard_updates_title || "Updates for your family"}
              </h2>
              <Link
                to="/news"
                className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
              >
                All news
              </Link>
            </div>
            {updates.length ? (
              <ul className="mt-4 space-y-2">
                {updates.map((item) => (
                  <li key={item.id} className="border border-border bg-card px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.priority && item.priority !== "normal" ? (
                        <span className="rounded-[3px] border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent">
                          {item.priority}
                        </span>
                      ) : null}
                      {item.team ? (
                        <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                          {names[item.team]}
                        </span>
                      ) : (
                        <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                          Club-wide
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold leading-snug">{item.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border border-dashed border-border bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
                No updates posted yet.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {spotlights.map((sport) => (
            <SportSpotlight
              key={sport.slug}
              sport={sport}
              note={nextForSport(sport.slug)?.title}
            />
          ))}

          <div>
            <h2 className="eyebrow text-muted-foreground">Quick actions</h2>
            <div className="mt-3">
              <QuickTiles />
            </div>
          </div>

          <div>
            <h2 className="eyebrow text-muted-foreground">Your sports</h2>
            <div className="mt-3 space-y-2">
              {sportLinks.map((sport) => (
                <Link
                  key={sport.slug}
                  to={`/${sport.slug}`}
                  className="group flex items-center gap-3 border border-border bg-card px-4 py-3 transition-colors hover:border-accent"
                >
                  <span className="h-9 w-1 shrink-0" style={{ backgroundColor: sport.accent }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{sport.name}</span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      {sport.wordmark}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-accent" />
                </Link>
              ))}
            </div>
          </div>

          <div className="border border-border bg-card p-4">
            <p className="eyebrow text-muted-foreground">Membership</p>
            <p className="mt-2 text-sm font-semibold">{ACCESS_LABELS[level] || "Member"}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isApproved
                ? "Your account is approved. Team content and private files are open."
                : "An administrator reviews every account by hand."}
            </p>
            <Link
              to="/membership"
              className="mt-3 inline-block text-[10px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
            >
              Membership details →
            </Link>
          </div>
        </aside>
      </div>

      <ClubMemories title={settings?.memories_title} intro={settings?.memories_intro} />
    </>
  );
}