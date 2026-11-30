import { Heart } from "lucide-react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

function PhotoGrid({ tags, isFavorite, onToggleFavorite }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tags.map((tag) => (
        <figure key={tag.id} className="overflow-hidden border border-border bg-card">
          <div className="aspect-[4/3] overflow-hidden bg-secondary">
            <Image
              src={tag.image}
              alt={tag.media_title || "Club photo"}
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold leading-tight">{tag.media_title || "Club photo"}</p>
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
      ))}
    </div>
  );
}

// Photos never leave the club gallery: this only renders the relationship rows
// that point at existing photos.
export default function PlayerCollection({ tags = [], favorites = [], onToggleFavorite }) {
  if (!tags.length) {
    return (
      <p className="border border-dashed border-border bg-card/50 px-5 py-8 text-center text-sm text-muted-foreground">
        No photos are connected to this player yet. Open any photo in the club gallery and choose
        “I'm in this photo” to start the collection.
      </p>
    );
  }

  const isFavorite = (tag) => favorites.some((f) => f.media === tag.media);
  const saved = tags.filter(isFavorite);

  return (
    <div className="space-y-8">
      {saved.length ? (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="display text-lg tracking-tight">Saved to your collection</h2>
            <span className="eyebrow text-muted-foreground/70">{saved.length} favorites</span>
          </div>
          <PhotoGrid tags={saved} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="display text-lg tracking-tight">Every tagged photo</h2>
          <span className="eyebrow text-muted-foreground/70">{tags.length} photos</span>
        </div>
        <PhotoGrid tags={tags} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
      </section>
    </div>
  );
}