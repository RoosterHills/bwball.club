import { useMemo } from "react";
import PageHeader from "@/components/site/PageHeader";
import MemberNotice from "@/components/membership/MemberNotice";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { LoadingBlock } from "@/components/site/Loading";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { buildActivity } from "@/lib/activity";

export default function Activity() {
  const { isApproved, status } = useMembership();
  const { teams } = useSiteData();
  const { items: imports, loading: importsLoading } = useCollection("StatImport", "-created_date");
  const { items: milestones, loading: milestonesLoading } = useCollection(
    "PlayerMilestone",
    "-created_date"
  );
  const { items: tags } = useCollection("PlayerPhotoTag", "-created_date");
  const { items: cards } = useCollection("TradingCard", "-created_date");
  const { items: players } = useCollection("Player", "sort_order");

  const events = useMemo(
    () => buildActivity({ imports, milestones, tags, cards, players, teams }, 60),
    [imports, milestones, tags, cards, players, teams]
  );

  if (!isApproved) return <MemberNotice status={status} />;

  return (
    <div>
      <PageHeader
        art="baseball"
        eyebrow="Club activity"
        title="What's happening"
        intro="New imports, milestones, records, photos, cards and profile updates, newest first. Every event comes straight from the records the club keeps."
      />

      <div className="shell py-8 sm:py-10">
        {importsLoading || milestonesLoading ? (
          <LoadingBlock label="Reading club activity" />
        ) : (
          <ActivityFeed events={events} empty="No activity recorded yet." />
        )}
      </div>
    </div>
  );
}