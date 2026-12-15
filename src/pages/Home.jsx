import { useSiteData } from "@/hooks/useSiteData";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useMembership } from "@/hooks/useMembership";
import ClubHero from "@/components/club/ClubHero";
import ClubPulse from "@/components/club/ClubPulse";
import ClubhouseDoors from "@/components/club/ClubhouseDoors";
import ClubMemories from "@/components/club/ClubMemories";
import MyClubBand from "@/components/home/MyClubBand";
import ThisWeek from "@/components/home/ThisWeek";
import LatestNews from "@/components/home/LatestNews";
import SponsorWall from "@/components/home/SponsorWall";
import PartnerStrip from "@/components/site/PartnerStrip";

export default function Home() {
  const { teams, sponsors, events, announcements } = useSiteData();
  const { settings } = useSiteContent();
  const { isAuthenticated, isApproved } = useMembership();

  return (
    <>
      <ClubHero authenticated={isAuthenticated} isApproved={isApproved} />

      <ClubPulse />

      {isAuthenticated ? <MyClubBand /> : null}

      <ClubhouseDoors />

      <ThisWeek events={events} teams={teams} />

      <LatestNews announcements={announcements} teams={teams} title={settings?.news_title} />

      <ClubMemories title={settings?.memories_title} intro={settings?.memories_intro} />

      <SponsorWall
        sponsors={sponsors}
        title={settings?.sponsors_title}
        intro={settings?.sponsors_intro}
      />

      <PartnerStrip />
    </>
  );
}
