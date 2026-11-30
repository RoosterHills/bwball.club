import { Link } from "react-router-dom";
import { useMembership, ACCESS_LABELS } from "@/hooks/useMembership";
import { useSiteData, useCollection } from "@/hooks/useSiteData";
import { upcomingEvents } from "@/lib/selectors";
import { LoadingBlock } from "@/components/site/Loading";
import TeamCoachPanel from "@/components/coach/TeamCoachPanel";

export default function CoachDashboard() {
  const { user, isAdmin, linkedTeams, level } = useMembership();
  const { teams, sports, sponsors, events, announcements, loading } = useSiteData();
  const { items: players } = useCollection("Player", "sort_order");
  const { items: resources } = useCollection("Resource", "sort_order");

  const myTeams = isAdmin ? teams : teams.filter((team) => linkedTeams.includes(team.id));
  const firstName = (user?.full_name || "").trim().split(" ")[0] || "Coach";

  if (loading) return <LoadingBlock label="Loading team command" />;

  return (
    <>
      <section className="border-b border-border bg-primary text-primary-foreground">
        <div className="shell flex flex-wrap items-end justify-between gap-6 py-10 sm:py-12">
          <div>
            <p className="eyebrow text-accent">Team command</p>
            <h1 className="display mt-3 text-4xl leading-[0.95] sm:text-5xl">
              Coaching dashboard
            </h1>
            <p className="mt-3 max-w-lg text-sm text-primary-foreground/60">
              {firstName}, every team you lead sits here: roster, next dates, notes and staff files.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[3px] border border-primary-foreground/25 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/70">
              {ACCESS_LABELS[level] || "Coach"}
            </span>
            {isAdmin ? (
              <Link
                to="/admin"
                className="bg-accent px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-foreground"
              >
                Command center
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="shell space-y-6 py-8 lg:py-10">
        {isAdmin && myTeams.length ? (
          <p className="text-xs text-muted-foreground">
            Organization view — showing all {myTeams.length} teams.
          </p>
        ) : null}

        {myTeams.length ? (
          myTeams.map((team) => (
            <TeamCoachPanel
              key={team.id}
              team={team}
              sport={sports.find((item) => item.id === team.sport) || null}
              sponsorName={sponsors.find((item) => item.id === team.sponsor)?.name || ""}
              players={players}
              events={upcomingEvents(events.filter((event) => event.team === team.id))}
              announcements={[...announcements].sort(
                (a, b) =>
                  new Date(b.publish_date || b.created_date || 0) -
                  new Date(a.publish_date || a.created_date || 0)
              )}
              resources={resources}
            />
          ))
        ) : (
          <div className="border border-dashed border-border bg-card px-6 py-12 text-center">
            <p className="eyebrow text-accent">No team linked</p>
            <h2 className="display mt-3 text-2xl">Your coaching access is not tied to a team yet</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              An organization administrator links your account to the team you coach. Once that is
              done, this dashboard fills in automatically.
            </p>
            <Link
              to="/membership"
              className="mt-6 inline-block border border-border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/80 hover:border-accent hover:text-accent"
            >
              My membership
            </Link>
          </div>
        )}
      </div>
    </>
  );
}