import { Link } from "react-router-dom";
import { FolderOpen, Tag } from "lucide-react";
import { Image } from "@/components/ui/image";
import RemovePhotoButton from "@/components/gallery/RemovePhotoButton";
import { parseTags } from "@/lib/photoTags";
import { displayPhotoTitle } from "@/lib/photoTitle";

// One gallery photo: where it is filed, the tags it carries, the athletes on it,
// and the actions the viewer is allowed to take.
export default function PhotoTile({
  asset,
  playerTags = [],
  canTag,
  canManage,
  onOpen,
  onTag,
  onOrganize,
  onRemoved,
  onTagFilter,
}) {
  const tags = parseTags(asset.tags);
  const place = [asset.gallery, asset.event_name, asset.tournament, asset.location]
    .filter(Boolean)
    .join(" · ");
  const fallback = asset.album_name || asset.gallery || place || "Club photo";
  const title = displayPhotoTitle(asset.title, fallback);

  return (
    <figure className="lift overflow-hidden border border-border bg-card">
      <button
        type="button"
        onClick={() => onOpen?.(asset)}
        className="aspect-[4/3] w-full overflow-hidden bg-secondary text-left"
        aria-label={`View ${title}`}
      >
        <Image
          src={asset.image}
          alt={title}
          fittingType="fill"
          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
        />
      </button>
      <figcaption className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-semibold leading-tight">{title}</p>
          {asset.album_name ? (
            <span className="shrink-0 rounded-[3px] border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-accent">
              {asset.album_name}
            </span>
          ) : null}
        </div>

        {asset.caption ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{asset.caption}</p>
        ) : null}
        {place ? <p className="eyebrow mt-2 text-muted-foreground/70">{place}</p> : null}
        {asset.photographer ? (
          <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
            Photo · {asset.photographer}
          </p>
        ) : null}

        {tags.length ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => onTagFilter?.(label)}
                className="rounded-[3px] bg-secondary px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground/60 transition-colors hover:text-accent"
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        {playerTags.length ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {playerTags.map((tag) => (
              <Link
                key={tag.id}
                to={`/players/${tag.player}`}
                className="rounded-[3px] border border-border px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground/70 transition-colors hover:border-accent hover:text-accent"
              >
                {tag.player_name}
              </Link>
            ))}
          </div>
        ) : null}

        {canTag || canManage ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
            {canManage ? (
              <button
                type="button"
                onClick={() => onOrganize(asset)}
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-accent"
              >
                <FolderOpen className="h-3 w-3" /> Album &amp; tags
              </button>
            ) : null}
            {canTag ? (
              <button
                type="button"
                onClick={() => onTag(asset)}
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-accent"
              >
                <Tag className="h-3 w-3" /> I&apos;m in this photo
              </button>
            ) : null}
            {canManage ? <RemovePhotoButton asset={asset} onRemoved={onRemoved} /> : null}
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}
