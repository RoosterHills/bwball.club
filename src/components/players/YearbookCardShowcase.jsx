import { useMemo, useState } from "react";
import { Image } from "@/components/ui/image";
import { Share2 } from "lucide-react";
import CardTile from "@/components/cards/CardTile";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { inCareerOrder } from "@/lib/cardCollection";
import { useCardDeleteAccess } from "@/hooks/useCardDeleteAccess";
import { toLightboxPhoto } from "@/lib/photoTitle";
import { BTN } from "@/lib/styles";

const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "this athlete";

/**
 * Highlight chapter: featured trading card + horizontal photo strip.
 */
export default function YearbookCardShowcase({
  player,
  cards = [],
  photoTags = [],
  showCards = true,
  showPhotos = true,
  canAddPhotos = false,
  onAddPhotos,
  onOpenStudio,
  onReload,
  stats = [],
}) {
  const { canDeleteCard } = useCardDeleteAccess();
  const [shareHint, setShareHint] = useState(false);
  const lightbox = usePhotoLightbox();

  const featured = useMemo(() => {
    const ordered = inCareerOrder(cards);
    return ordered[0] || null;
  }, [cards]);

  const strip = useMemo(() => photoTags.filter((t) => t.image).slice(0, 12), [photoTags]);

  return (
    <section className="border-b border-border bg-background">
      <div className="shell py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Highlight
          </p>
          <h2 className="display mt-2 text-3xl leading-none sm:text-4xl">
            The card &amp; the wall
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The keepsake families screenshot into GameChanger — and the photos that make the
            seasons feel real.
          </p>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
          {/* Featured card */}
          <div>
            {!showCards ? (
              <WarmEmpty
                title="Cards are private for now"
                body={`${firstName(player.name)}'s family has trading cards turned off for public viewing.`}
              />
            ) : featured ? (
              <div className="space-y-4">
                <div className="mx-auto w-full max-w-[280px]">
                  <CardTile
                    card={featured}
                    stats={stats}
                    canDelete={canDeleteCard(featured, player)}
                    onDeleted={() => onReload?.()}
                  />
                </div>
                <p className="text-center text-xs text-muted-foreground">
                  Tap the card to flip it. Use Share on the card for GameChanger or Messages.
                </p>
                {cards.length > 1 ? (
                  <p className="text-center text-[11px] uppercase tracking-[0.14em] text-muted-foreground/70">
                    {cards.length} cards in the trophy case · scroll the story for more
                  </p>
                ) : null}
              </div>
            ) : (
              <WarmEmpty
                title={`No card pressed for ${firstName(player.name)} yet`}
                body={`Create ${firstName(player.name)}'s first Big Walnut collector card — the one you'd tape in a locker and share into GameChanger.`}
                action={
                  onOpenStudio ? (
                    <button type="button" onClick={onOpenStudio} className={BTN.accent}>
                      <Share2 className="h-3.5 w-3.5" />
                      Press their first card
                    </button>
                  ) : null
                }
              />
            )}
          </div>

          {/* Photo strip */}
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Photo wall
                </p>
                <h3 className="display mt-1 text-2xl">Moments from the club</h3>
              </div>
              {canAddPhotos && showPhotos ? (
                <button
                  type="button"
                  onClick={onAddPhotos}
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  Add photos
                </button>
              ) : null}
            </div>

            {!showPhotos ? (
              <WarmEmpty
                title="Photos are private for now"
                body="This family has photo sharing turned off for this athlete."
              />
            ) : strip.length ? (
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
                {strip.map((tag, index) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => lightbox.openAt(index)}
                    className="relative w-[148px] shrink-0 overflow-hidden bg-secondary text-left sm:w-[168px]"
                    aria-label="View full photo"
                  >
                    <div className="aspect-[4/5] overflow-hidden">
                      <Image
                        src={tag.image}
                        alt={tag.media_title || "Club photo"}
                        fittingType="fill"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {(tag.season || tag.event_name) && (
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/90 to-transparent px-2.5 pb-2.5 pt-8 text-[10px] uppercase tracking-[0.12em] text-primary-foreground/85">
                        {[tag.event_name, tag.season].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <WarmEmpty
                title={`Start ${firstName(player.name)}'s Big Walnut wall`}
                body={`Every season starts with swing one — add ${firstName(player.name)}'s first photo and the yearbook comes alive.`}
                action={
                  canAddPhotos ? (
                    <button type="button" onClick={onAddPhotos} className={BTN.accent}>
                      Add the first photo
                    </button>
                  ) : null
                }
              />
            )}

            {shareHint ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Tip: open the card actions and tap Share to drop a PNG straight into GameChanger.
              </p>
            ) : featured && showCards ? (
              <button
                type="button"
                onClick={() => setShareHint(true)}
                className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
              >
                How do I share this card?
              </button>
            ) : null}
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
            tag: [tag.event_name, tag.season].filter(Boolean).join(" · "),
          })
        )}
      />
    </section>
  );
}

function WarmEmpty({ title, body, action }) {
  return (
    <div className="bg-secondary/50 px-5 py-8 text-center sm:px-8">
      <p className="display text-xl leading-tight">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
