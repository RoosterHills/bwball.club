import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import CardTile from "@/components/cards/CardTile";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { inCareerOrder } from "@/lib/cardCollection";
import { photosAllowed, tradingCardsAllowed } from "@/lib/playerVisibility";
import { toLightboxPhoto } from "@/lib/photoTitle";
import { BTN } from "@/lib/styles";

const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "them";

/**
 * Recent photos + trading card preview — family moments, not admin lists.
 */
export default function KidMemories({
  player,
  tags = [],
  cards = [],
  stats = [],
  isOwner = false,
  isStaff = false,
  onAddPhoto,
  onShareCard,
  onCardNode,
}) {
  const showPhotos = photosAllowed(player, { isStaff, isOwner });
  const showCards = tradingCardsAllowed(player, { isStaff, isOwner });
  const lightbox = usePhotoLightbox();
  const strip = useMemo(
    () => tags.filter((t) => t.status === "approved" && t.image).slice(0, 10),
    [tags]
  );
  const featured = useMemo(() => inCareerOrder(cards)[0] || null, [cards]);
  const name = firstName(player?.name);

  return (
    <section className="border-b border-border bg-background">
      <div className="shell py-10 sm:py-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Recent memories
                </p>
                <h2 className="display mt-2 text-3xl leading-none">Latest photos</h2>
              </div>
              {isOwner && showPhotos ? (
                <button
                  type="button"
                  onClick={onAddPhoto}
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  Add a photo
                </button>
              ) : null}
            </div>

            {!showPhotos ? (
              <p className="mt-6 bg-secondary/50 px-5 py-8 text-center text-sm leading-relaxed text-muted-foreground">
                Photos are private for {name} right now.
              </p>
            ) : strip.length ? (
              <div className="mt-6 -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {strip.map((tag, index) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => lightbox.openAt(index)}
                    className="relative w-[132px] shrink-0 overflow-hidden bg-secondary text-left sm:w-[152px]"
                    aria-label="View full photo"
                  >
                    <div className="aspect-[4/5]">
                      <Image
                        src={tag.image}
                        alt={tag.media_title || "Club photo"}
                        fittingType="fill"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-6 bg-secondary/50 px-5 py-8 text-center">
                <p className="display text-xl leading-tight">
                  Start {name}&apos;s Big Walnut wall
                </p>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  Every season starts with swing one — add a photo and this home fills with moments.
                </p>
                {isOwner ? (
                  <button type="button" onClick={onAddPhoto} className={`${BTN.accent} mt-5`}>
                    Add a photo
                  </button>
                ) : null}
              </div>
            )}
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Trading card
            </p>
            <h3 className="display mt-2 text-2xl leading-none">Ready to share</h3>

            {!showCards ? (
              <p className="mt-5 bg-secondary/50 px-4 py-6 text-center text-sm text-muted-foreground">
                Trading cards are private for this athlete.
              </p>
            ) : featured ? (
              <div className="mt-5 space-y-3">
                <div className="mx-auto w-full max-w-[240px]">
                  <CardTile
                    card={featured}
                    stats={stats}
                    canDelete={false}
                    onNode={onCardNode}
                  />
                </div>
                <button type="button" onClick={onShareCard} className={`${BTN.ghost} w-full`}>
                  Share card
                </button>
              </div>
            ) : (
              <div className="mt-5 bg-secondary/50 px-4 py-6 text-center">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  No card pressed for {name} yet — open the yearbook to create their first Big
                  Walnut collector card.
                </p>
                <Link
                  to={`/players/${player.id}`}
                  className="mt-4 inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  Open yearbook →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={strip.map((tag) =>
          toLightboxPhoto(tag, {
            title: tag.media_title,
            tag: player?.name || "Club photo",
          })
        )}
      />
    </section>
  );
}
