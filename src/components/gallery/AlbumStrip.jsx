import { FolderOpen, Layers } from "lucide-react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const TILE = "w-[150px] shrink-0 overflow-hidden border text-left transition-colors sm:w-[176px]";

function Cover({ src, icon: Icon }) {
  return (
    <div className="relative aspect-[3/2] overflow-hidden bg-secondary">
      {src ? (
        <Image src={src} alt="" fittingType="fill" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Icon className="h-5 w-5 text-muted-foreground/40" />
        </div>
      )}
    </div>
  );
}

function Caption({ name, count, on }) {
  return (
    <div className="p-2.5">
      <p
        className={cn(
          "truncate text-[12px] font-semibold leading-tight",
          on ? "text-accent" : "text-foreground"
        )}
      >
        {name}
      </p>
      <p className="num mt-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        {count} {count === 1 ? "photo" : "photos"}
      </p>
    </div>
  );
}

// Album folders across the top of the gallery: everything the club has done,
// grouped by the moments that made it.
export default function AlbumStrip({ albums = [], photos = [], selectedId, onSelect, showUnfiled }) {
  const countFor = (id) => photos.filter((photo) => photo.album === id).length;
  const coverFor = (id) =>
    photos.find((photo) => photo.album === id && photo.image)?.image || "";
  const unfiled = photos.filter((photo) => !photo.album).length;

  if (!albums.length && !(showUnfiled && unfiled)) return null;

  return (
    <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
      <button
        type="button"
        onClick={() => onSelect("all")}
        className={cn(
          TILE,
          selectedId === "all" ? "border-accent" : "border-border hover:border-accent"
        )}
      >
        <div className="flex aspect-[3/2] items-center justify-center bg-primary text-primary-foreground">
          <Layers className="h-5 w-5 text-accent" />
        </div>
        <Caption name="Everything" count={photos.length} on={selectedId === "all"} />
      </button>

      {albums.map((album) => (
        <button
          key={album.id}
          type="button"
          onClick={() => onSelect(album.id)}
          className={cn(
            TILE,
            selectedId === album.id ? "border-accent" : "border-border hover:border-accent"
          )}
        >
          <Cover src={coverFor(album.id)} icon={FolderOpen} />
          <Caption
            name={album.name}
            count={countFor(album.id)}
            on={selectedId === album.id}
          />
        </button>
      ))}

      {showUnfiled && unfiled ? (
        <button
          type="button"
          onClick={() => onSelect("unfiled")}
          className={cn(
            TILE,
            selectedId === "unfiled" ? "border-accent" : "border-border hover:border-accent"
          )}
        >
          <Cover src="" icon={FolderOpen} />
          <Caption name="Not in an album" count={unfiled} on={selectedId === "unfiled"} />
        </button>
      ) : null}
    </div>
  );
}