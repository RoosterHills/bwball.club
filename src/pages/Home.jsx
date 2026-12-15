import { useSiteData } from "@/hooks/useSiteData";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useMembership } from "@/hooks/useMembership";
import { nextEventFor } from "@/lib/selectors";
import ClubHero from "@/components/club/ClubHero";
import SplashFeed from "@/components/club/SplashFeed";
import ClubMemories from "@/components/club/ClubMemories";
import ReturnBand from "@/components/club/ReturnBand";
import MyClubBand from "@/components/home/MyClubBand";
import SportPillarCard from "@/components/club/SportPillarCard";
import { SPORT_LIST } from "@/lib/sportThemes";
import Section from "@/components/site/Section";
import ThisWeek from "@/components/home/ThisWeek";
import LatestNews from "@/components/home/LatestNews";
import SponsorWall from "@/components/home/SponsorWall";
import PartnerStrip from "@/components/site/PartnerStrip";

const CLUB_VALUES = [
  {
    title: "One organization",
    text: "Every team belongs to Big Walnut Ball Club. Same board, same families, same standard.",
  },
  {
    title: "Long-term development",
    text: "Players are developed across seasons, not just for one roster. Coaches plan the next level.",
  },
  {
    title: "Belonging",
    text: "Families join or claim a profile, then coaches approve community requests so everyone knows who is in the room.",
  },
];

export default function Home() {
  const { teams, sponsors, events, announcements } = useSiteData();
  const { settings } = useSiteContent();
  const { user, isAuthenticated, isApproved, status, linkedTeams } = useMembership();

  const myTeams = teams.filter((team) => linkedTeams.includes(team.id));
  const nextEvent = myTeams.length ? nextEventFor(events, myTeams[0].id) : null;

  return (
    <>
      <ClubHero
        siteName={settings?.site_name}
        authenticated={isAuthenticated}
        isApproved={isApproved}
      />

      <SplashFeed />

      {isAuthenticated ? <MyClubBand /> : null}

      {isAuthenticated ? (
        <ReturnBand user={user} status={status} teams={myTeams} nextEvent={nextEvent} />
      ) : null}

      <Section
        id="sports"
        eyebrow="Choose your experience"
        title="Two sports. One club."
        intro="Basketball and baseball are equal pillars of Big Walnut Ball Club. Each has its own identity, coaches, and calendar — and the same club behind it."
      >
        <div className="grid gap-5 md:grid-cols-2">
          {SPORT_LIST.map((sport) => (
            <SportPillarCard key={sport.slug} sport={sport} />
          ))}
        </div>
      </Section>

      <div className="bg-secondary/40">
        <Section eyebrow="The club" title="What every family joins">
          <div className="grid gap-4 sm:grid-cols-3">
            {CLUB_VALUES.map((value) => (
              <div key={value.title} className="border border-border bg-card p-5">
                <span className="block h-0.5 w-8 bg-accent" />
                <h3 className="display mt-3 text-lg leading-tight">{value.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{value.text}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <ThisWeek events={events} teams={teams} />
      <LatestNews announcements={announcements} teams={teams} title={settings?.news_title} />
      <SponsorWall
        sponsors={sponsors}
        title={settings?.sponsors_title}
        intro={settings?.sponsors_intro}
      />
      <ClubMemories title={settings?.memories_title} intro={settings?.memories_intro} />
      <PartnerStrip />
    </>
  );
}