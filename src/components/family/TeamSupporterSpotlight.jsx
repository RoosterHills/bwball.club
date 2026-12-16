import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import KidNextUp from "@/components/family/KidNextUp";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { toLightboxPhoto } from "@/lib/photoTitle";
import { teamPath, teamShortName, recordLine } from "@/lib/selectors";

/**
 * Warm clubhouse home for approved fans/supporters who follow a team (or sport)
 * but aren't linked to an individual kid — next game, schedule, news, keepsakes.
 */
export default function TeamSupporterSpotlight({
  firstName,
  greeting,
  team,
  sportName = "",
  nextEvent,
  thisWeek = [],
  photos = [],
  cards = [],
}) {
  const lightbox = usePhotoLightbox();
  if (!team) return null;

  const label = teamShortName(team);
  const hub = teamPath(team);
  const previewPhotos = photos.filter((photo) => photo.image).slice(0, 6);

  return (
    <>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,hsl(var(--accent)/0.22),transparent_50%)]" />
        <div className="shell relative py-12 sm:py-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            {greeting} · Team supporter
          </p>
          <h1 className="display mt-3 max-w-2xl text-4xl leading-[0.92] sm:text-5xl">
            You&apos;re cheering for {label}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/70 sm:text-base">
            Welcome in, {firstName}. Next game, this week&apos;s slate, club news, and approved
            keepsakes for {label}
            {sportName ? ` · ${sportName}` : ""} — no family tools, just the roar from the stands.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/55">
            {recordLine(team) ? <span>{recordLine(team)}</span> : null}
            {team.season ? <span>{team.season}</span> : null}
            {sportName ? <span>{sportName}</span> : null}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={hub}
              className="bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-foreground"
            >
              Open team hub
            </Link>
            <Link
              to="/news"
              className="border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
            >
              Team news
            </Link>
            <Link
              to="/schedule"
              className="border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
            >
              Full schedule
            </Link>
          </div>
        </div>
      </section>

      <KidNextUp event={nextEvent} team={team} thisWeek={thisWeek} />

      {(photos.length > 0 || cards.length > 0) && (
        <section className="border-b border-border bg-background">
          <div className="shell py-8 sm:py-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Approved keepsakes
            </p>
            <h2 className="display mt-2 text-2xl sm:text-3xl">Photos &amp; cards from the sideline</h2>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              View and share what families and coaches have published — read-only for supporters.
            </p>

            {previewPhotos.length ? (
              <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {previewPhotos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => lightbox.openAt(index)}
                    className="relative aspect-[3/4] overflow-hidden bg-secondary"
                    aria-label="View full photo"
                  >
                    <Image
                      src={photo.image}
                      alt=""
                      fittingType="fill"
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            ) : null}

            {cards.length ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {cards.slice(0, 4).map((card) => (
                  <Link
                    key={card.id}
                    to="/cards"
                    className="relative aspect-[2.5/3.5] overflow-hidden border border-border bg-secondary"
                  >
                    {card.front_image || card.image ? (
                      <Image
                        src={card.front_image || card.image}
                        alt=""
                        fittingType="fill"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Card
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-4">
              <Link
                to="/gallery"
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
              >
                Browse gallery →
              </Link>
              <Link
                to="/cards"
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
              >
                Trading card binder →
              </Link>
            </div>
          </div>
        </section>
      )}

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={previewPhotos.map((photo) =>
          toLightboxPhoto(photo, { tag: label || "Club photo" })
        )}
      />
    </>
  );
}
