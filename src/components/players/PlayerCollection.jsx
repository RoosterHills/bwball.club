import { Heart } from "lucide-react";
import { Image } from "@/components/ui/image";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { displayPhotoTitle, toLightboxPhoto } from "@/lib/photoTitle";
import { cn } from "@/lib/utils";

function PhotoGrid({ tags, isFavorite, onToggleFavorite, onOpen }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tags.map((tag, index) => {
        const fallback = [tag.event_name, tag.tournament, tag.season, tag.location]
          .filter(Boolean)
          .join(" · ") || "Club photo";
        const title = displayPhotoTitle(tag.media_title, fallback);
        return (
          <figure key={tag.id} className="overflow-hidden border border-border bg-card">
            <button
              type="button"
              onClick={() => onOpen?.(index)}
              className="aspect-[4/3] w-full overflow-hidden bg-secondary text-left"
              aria-label={`View ${title}`}
            >
              <Image
                src={tag.image}
                alt={title}
                fittingType="fill"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </button>
            <figcaption className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold leading-tight">{title}</p>
                {onToggleFavorite ? (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(tag)}
                    aria-label={isFavorite(tag) ? "Remove from favorites" : "Save to favorites"}
                    className={cn(
                      "shrink-0 transition-colors",
                      isFavorite(tag) ? "text-accent" : "text-muted-foreground/50 hover:text-accent"
                    )}
                  >
                    <Heart className="h-4 w-4" fill={isFavorite(tag) ? "currentColor" : "none"} />
                  </button>
                ) : null}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {[tag.tournament, tag.event_name, tag.location].filter(Boolean).join(" · ") ||
                  tag.season ||
                  ""}
              </p>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

// Photos never leave the club gallery: this only renders the relationship rows
// that point at existing photos.
export default function PlayerCollection({ tags = [], favorites = [], onToggleFavorite }) {
  const lightbox = usePhotoLightbox();

  if (!tags.length) {
    return (
      <p className="bg-secondary/50 px-5 py-8 text-center text-sm leading-relaxed text-muted-foreground">
        Every season starts with swing one — open a club gallery photo and choose “I&apos;m in this
        photo” to start this athlete&apos;s Big Walnut wall.
      </p>
    );
  }

  const isFavorite = (tag) => favorites.some((f) => f.media === tag.media);
  const saved = tags.filter(isFavorite);
  // Lightbox always walks the full tagged wall (every tagged photo).
  const lightboxPhotos = tags.map((tag) =>
    toLightboxPhoto(tag, {
      title: tag.media_title,
      tag: [tag.event_name, tag.season].filter(Boolean).join(" · "),
    })
  );

  const openFrom = (list, indexInList) => {
    const item = list[indexInList];
    const absolute = tags.findIndex((t) => t.id === item?.id);
    lightbox.openAt(absolute >= 0 ? absolute : indexInList);
  };

  return (
    <div className="space-y-8">
      {saved.length ? (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="display text-lg tracking-tight">Saved to your collection</h2>
            <span className="eyebrow text-muted-foreground/70">{saved.length} favorites</span>
          </div>
          <PhotoGrid
            tags={saved}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
            onOpen={(index) => openFrom(saved, index)}
          />
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="display text-lg tracking-tight">Every tagged photo</h2>
          <span className="eyebrow text-muted-foreground/70">{tags.length} photos</span>
        </div>
        <PhotoGrid
          tags={tags}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
          onOpen={(index) => openFrom(tags, index)}
        />
      </section>

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={lightboxPhotos}
      />
    </div>
  );
}
