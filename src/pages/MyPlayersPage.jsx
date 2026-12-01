import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, IdCard } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import MyPlayers from "@/components/dashboard/MyPlayers";
import MemberNotice from "@/components/membership/MemberNotice";
import FollowButton from "@/components/players/FollowButton";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useFollows } from "@/hooks/useFollows";
import { useMembership } from "@/hooks/useMembership";
import { BTN } from "@/lib/styles";
import { teamPath } from "@/lib/selectors";

// One destination for the athletes and teams a family actually cares about, so
// following has somewhere to land that is not buried inside the dashboard.
export default function MyPlayersPage() {
  const { isApproved, status } = useMembership();
  const { players: follows, teams: teamFollows, loading } = useFollows();
  const { items: allPlayers } = useCollection("Player", "sort_order");
  const { teams, events } = useSiteData();

  if (!isApproved) return <MemberNotice status={status} />;

  const followed = follows
    .map((row) => allPlayers.find((player) => player.id === row.player))
    .filter(Boolean);
  const followedTeams = teamFollows
    .map((row) => teams.find((team) => team.id === row.team))
    .filter(Boolean);

  return (
    <div>
      <PageHeader
        art="club"
        eyebrow="My players"
        title="The athletes you follow"
        intro="Following is personalization, never permission: follow a player or a team and their season, photos, milestones and cards follow you back."
      />

      <div className="shell space-y-8 py-8 sm:py-10">
        <MyPlayers
          players={followed}
          teams={teams}
          events={events}
          loading={loading}
          emptyLabel="Follow an athlete from any player record and they appear here with their season, photos and cards."
        />

        {followedTeams.length ? (
          <section>
            <h2 className="display border-b border-border pb-3 text-2xl">Teams you follow</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {followedTeams.map((team) => (
                <article
                  key={team.id}
                  className="flex items-center justify-between gap-3 border border-border bg-card px-4 py-3"
                >
                  <Link to={teamPath(team)} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-tight hover:text-accent">
                      {[team.age_group, team.name].filter(Boolean).join(" ")}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {[team.season, team.division].filter(Boolean).join(" · ") || "Team hub"}
                    </span>
                  </Link>
                  <FollowButton
                    entity="TeamFollow"
                    field="team"
                    targetId={team.id}
                    targetName={[team.age_group, team.name].filter(Boolean).join(" ")}
                    className="shrink-0"
                  />
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="display border-b border-border pb-3 text-2xl">Keep going</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link to="/records" className={`${BTN.ghost} justify-between`}>
              <span className="inline-flex items-center gap-2">
                <BarChart3 className="h-3.5 w-3.5 text-accent" /> Stats, records & leaderboards
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/cards" className={`${BTN.ghost} justify-between`}>
              <span className="inline-flex items-center gap-2">
                <IdCard className="h-3.5 w-3.5 text-accent" /> Trading cards & card builder
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}