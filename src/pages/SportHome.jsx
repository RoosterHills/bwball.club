import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CalendarDays, ClipboardList } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useSiteData } from "@/hooks/useSiteData";
import { sportBySlug, sportVars } from "@/lib/sportThemes";
import { brandFor } from "@/lib/brand";
import { nextEventFor, teamNameMap, upcomingEvents } from "@/lib/selectors";
import Section from "@/components/site/Section";
import TeamCard from "@/components/site/TeamCard";
import EventRow from "@/components/site/EventRow";
import AnnouncementCard from "@/components/site/AnnouncementCard";
import { LoadingBlock } from "@/components/site/Loading";
import BasketballHero from "@/components/basketball/BasketballHero";
import MascotArt from "@/components/basketball/MascotArt";

export default function SportHome() {
  const { pathname } = useLocation();
  const slug = pathname.split("/").filter(Boolean)[0];
  const sport = sportBySlug(slug) || sportBySlug("baseball");

  const { teams, brands, sports, sponsors, events, announcements, loading } = useSiteData();
  const sportRecord = sports.find((s) => s.slug === sport.slug);
  const sportTeams = sportRecord ? teams.filter((team) => team.sport === sportRecord.id) : [];
  const teamIds = new Set(sportTeams.map((team) => team.id));
  const names = teamNameMap(teams);

  const sportEvents = upcomingEvents(events.filter((event) => teamIds.has(event.team)));
  const sportNews = [...announcements]
    .filter((item) => !item.team || teamIds.has(item.team))
    .sort(
      (a, b) =>
        new Date(b.publish_date || b.created_date || 0) -
        new Date(a.publish_date || a.created_date || 0)
    )
    .slice(0, 3);

  const surfaceVars = { ...sportVars(sport), ...(sport.tokens || {}) };

  return (
    <div style={surfaceVars} className={sport.art ? "bg-background text-foreground" : undefined}>
      {sport.art ? (
        <BasketballHero sport={sport} />
      ) : (
      <section className="brand-band relative overflow-hidden">
        <div className="stitch absolute inset-0 opacity-40" />
        <div className="shell relative grid gap-10 py-14 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <Link
              to="/"
              className="eyebrow inline-flex items-center gap-2 text-white/60 transition-colors hover:text-[var(--brand-accent)]"
            >
              ← Big Walnut Ball Club
            </Link>
            <p className="eyebrow brand-accent-text mt-5">{sport.eyebrow}</p>
            <h1 className="display mt-4 max-w-xl text-[2.6rem] leading-[0.94] text-[var(--brand-on-primary)] sm:text-5xl lg:text-[3.6rem]">
              {sport.headline}
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/70">
              {sport.intro}
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              <Link
                to="/enrollment"
                className="inline-flex items-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ backgroundColor: sport.accent, color: "#141414" }}
              >
                <ClipboardList className="h-3.5 w-3.5" /> Enrollment
              </Link>
              <Link
                to="/schedule"
                className="inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
              >
                <CalendarDays className="h-3.5 w-3.5" /> Schedule
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
              {sport.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden border border-white/20">
            <Image
              src={sport.hero}
              alt={`${sport.name} at Big Walnut Ball Club`}
              fittingType="fill"
              className="h-full w-full object-cover"
            />
            {sport.crest ? (
              <span className="absolute bottom-4 left-4 flex h-16 w-16 items-center justify-center overflow-hidden border border-white/25 bg-black/50 p-1">
                <Image src={sport.crest} alt="" fittingType="cover" className="h-full w-full object-cover" />
              </span>
            ) : null}
          </div>
        </div>
      </section>
      )}

      {loading ? (
        <LoadingBlock label="Loading teams" />
      ) : (
        <>
          <Section
            eyebrow="Teams"
            title={`${sport.name} teams`}
            intro={
              sportTeams.length
                ? "Every roster has its own hub with the schedule, coaches, photos, and team links."
                : sport.registerNote
            }
            action={
              <Link
                to="/enrollment"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent hover:underline"
              >
                Enrollment →
              </Link>
            }
          >
            {sportTeams.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {sportTeams.map((team) => (
                  <TeamCard
                    key={team.id}
                    team={team}
                    brand={brandFor(team, brands)}
                    sponsors={sponsors}
                    nextEvent={nextEventFor(events, team.id)}
                    parentBrand={sport.wordmark}
                    art={sport.art?.action}
                  />
                ))}
              </div>
            ) : (
              <div className="border border-border bg-card/60 px-6 py-12 text-center">
                {sport.art ? (
                  <MascotArt src={sport.art.alt} className="mx-auto mb-5 h-28 w-28" alt="" />
                ) : null}
                <p className="display text-2xl leading-tight">Placement comes from our coaches</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Families are invited onto teams by our coaching staff, never through this site.
                  Once your player is placed, season enrollment opens here.
                </p>
                <Link
                  to="/enrollment"
                  className="mt-5 inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
                >
                  Enrollment center <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </Section>

          {sportTeams.length ? (
          <div className="bg-secondary/40">
            <Section
              eyebrow="On the calendar"
              title={`${sport.name} next up`}
              action={
                <Link
                  to="/schedule"
                  className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent hover:underline"
                >
                  Full schedule →
                </Link>
              }
            >
              <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                <div className="border border-border bg-card px-5">
                  {sportEvents.length ? (
                    sportEvents
                      .slice(0, 6)
                      .map((event) => (
                        <EventRow key={event.id} event={event} teamName={names[event.team]} />
                      ))
                  ) : (
                    <div className="py-10 text-center">
                      {sport.art ? (
                        <MascotArt src={sport.art.alt} className="mx-auto mb-3 h-20 w-20" alt="" />
                      ) : null}
                      <p className="text-sm text-muted-foreground">
                        No {sport.name.toLowerCase()} events on the calendar yet.
                      </p>
                    </div>
                  )}
                </div>

                <div className="relative overflow-hidden border border-border bg-card p-5">
                  {sport.art ? (
                    <MascotArt
                      src={sport.art.hero}
                      className="pointer-events-none absolute -right-6 -top-4 h-32 w-32 opacity-[0.08]"
                      alt=""
                    />
                  ) : null}
                  <p className="eyebrow relative text-muted-foreground">Program updates</p>
                  {sportNews.length ? (
                    <ul className="mt-4 space-y-4">
                      {sportNews.map((item) => (
                        <li key={item.id} className="border-b border-border/70 pb-4 last:border-0 last:pb-0">
                          <p className="text-sm font-semibold leading-snug">{item.title}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {item.body}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="mt-4 text-center">
                      {sport.art ? (
                        <MascotArt src={sport.art.alt} className="mx-auto mb-2 h-16 w-16" alt="" />
                      ) : null}
                      <p className="text-xs text-muted-foreground">
                        No updates posted yet. Announcements for this sport will appear here.
                      </p>
                    </div>
                  )}
                  <Link
                    to="/news"
                    className="mt-5 inline-block text-[11px] font-semibold uppercase tracking-[0.16em] text-accent hover:underline"
                  >
                    All news →
                  </Link>
                </div>
              </div>
            </Section>
          </div>
          ) : null}

          <Section
            eyebrow="Development"
            title={`How we build ${sport.name.toLowerCase()} players`}
            intro="The same four promises follow every player in the program, from their first season to their last."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {sport.values.map((value, index) => (
                <div key={value.title} className="border border-border bg-card p-5">
                  <span className="num text-[11px] font-semibold text-accent">
                    0{index + 1}
                  </span>
                  <h3 className="display mt-2 text-lg leading-tight">{value.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{value.text}</p>
                </div>
              ))}
            </div>
          </Section>

          <div className="bg-secondary/40">
            <Section eyebrow="From the program" title="Latest updates">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {sportNews.length ? (
                  sportNews.map((item) => (
                    <AnnouncementCard
                      key={item.id}
                      announcement={item}
                      teamName={names[item.team]}
                    />
                  ))
                ) : (
                  <div className="border border-border bg-card/60 px-5 py-10 text-center sm:col-span-2 lg:col-span-3">
                    {sport.art ? (
                      <MascotArt src={sport.art.alt} className="mx-auto mb-3 h-24 w-24" alt="" />
                    ) : null}
                    <p className="text-sm text-muted-foreground">
                      No updates posted for this sport yet.
                    </p>
                  </div>
                )}
              </div>
            </Section>
          </div>

          <section className="brand-band">
            <div className="shell flex flex-wrap items-center justify-between gap-6 py-12">
              <div>
                <p className="eyebrow brand-accent-text">Season enrollment</p>
                <h2 className="display mt-2 text-2xl leading-tight text-[var(--brand-on-primary)] sm:text-3xl">
                  {sport.headline}
                </h2>
                <p className="mt-2 max-w-lg text-sm text-white/70">
                  {sport.registerNote} One family account keeps you connected to every team your
                  player is placed on.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/enrollment"
                  className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em]"
                  style={{ backgroundColor: sport.accent, color: "#141414" }}
                >
                  Enrollment center
                </Link>
                <Link
                  to="/membership"
                  className="border border-white/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
                >
                  Membership
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}