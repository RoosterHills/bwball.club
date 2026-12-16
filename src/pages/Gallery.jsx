import { useMemo, useState } from "react";
import { FolderPlus, Search } from "lucide-react";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import ClubWatermarks from "@/components/sport/ClubWatermarks";
import TagPhotoDialog from "@/components/players/TagPhotoDialog";
import BulkPhotoDialog from "@/components/players/BulkPhotoDialog";
import AlbumStrip from "@/components/gallery/AlbumStrip";
import AlbumManager from "@/components/gallery/AlbumManager";
import PhotoTile from "@/components/gallery/PhotoTile";
import OrganizePhotoDialog from "@/components/gallery/OrganizePhotoDialog";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { distinctTags, parseTags } from "@/lib/photoTags";
import { toLightboxPhoto } from "@/lib/photoTitle";
import { isYearbookListed } from "@/lib/playerStatus";
import { BTN, INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ALL = "all";
const UNFILED = "unfiled";

export default function Gallery() {
  const { items, loading, reload } = useCollection("MediaAsset", "sort_order");
  const { isApproved, isAdmin, level, canCreateKeepsakes } = useMembership();
  const { items: tagRows, reload: reloadTags } = useCollection("PlayerPhotoTag", "-created_date");
  const { items: playerRows } = useCollection("Player", "sort_order");
  const { items: albumRows, reload: reloadAlbums } = useCollection("PhotoAlbum", "sort_order");

  const [albumId, setAlbumId] = useState(ALL);
  const [activeTag, setActiveTag] = useState("");
  const [query, setQuery] = useState("");
  const [tagTarget, setTagTarget] = useState(null);
  const [organizeTarget, setOrganizeTarget] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const lightbox = usePhotoLightbox();

  const canManage = isAdmin || level === "coach" || level === "team_admin";

  const albums = useMemo(() => albumRows.filter((row) => row.active !== false), [albumRows]);

  const tagsByMedia = useMemo(() => {
    const map = {};
    tagRows
      .filter((tag) => tag.status === "approved" && tag.media)
      .forEach((tag) => {
        map[tag.media] = [...(map[tag.media] || []), tag];
      });
    return map;
  }, [tagRows]);

  const photos = useMemo(
    () =>
      items.filter(
        (asset) =>
          !asset.archived && (!asset.privacy || asset.privacy === "public") && asset.image
      ),
    [items]
  );

  const availableTags = useMemo(() => distinctTags(photos), [photos]);

  const shown = useMemo(() => {
    let rows = photos;
    if (albumId === UNFILED) rows = rows.filter((photo) => !photo.album);
    else if (albumId !== ALL) rows = rows.filter((photo) => photo.album === albumId);

    if (activeTag) {
      rows = rows.filter((photo) => parseTags(photo.tags).includes(activeTag));
    }

    const search = query.trim().toLowerCase();
    if (search) {
      rows = rows.filter((photo) =>
        [photo.title, photo.caption, photo.album_name, photo.gallery, photo.event_name, photo.tournament, photo.location, photo.tags]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(search)
      );
    }
    return rows;
  }, [photos, albumId, activeTag, query]);

  const filtering = albumId !== ALL || !!activeTag || !!query.trim();

  const clearFilters = () => {
    setAlbumId(ALL);
    setActiveTag("");
    setQuery("");
  };

  return (
    <div>
      <div className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="stitch absolute inset-0 opacity-40" aria-hidden="true" />
        <ClubWatermarks opacity={0.14} />
        <div className="shell relative py-10 sm:py-14">
          <p className="eyebrow text-accent">Club memories</p>
          <h1 className="display mt-3 text-4xl leading-[0.95] sm:text-5xl">
            Our seasons, in pictures
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/60">
            Championships, tournament wins, practices, community service days, team outings and the
            field work that made it all possible. Browse by album or tag, or search for a place, a
            moment or a face. Everything here is shared with the whole community.
          </p>
        </div>
      </div>

      <div className="shell py-8 sm:py-10">
        {isApproved && canCreateKeepsakes ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">Upload photos to the gallery</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Families, players, and coaches can upload a whole album, tag athletes, and file
                photos under a club album. Admins are notified of every batch.
              </p>
            </div>
            <button type="button" onClick={() => setBulkOpen(true)} className={BTN.accent}>
              Add photos
            </button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-muted-foreground">Albums</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Team outings, field improvements, the moments that make the club.
            </p>
          </div>
          {canManage ? (
            <button type="button" onClick={() => setManageOpen(true)} className={BTN.ghost}>
              <FolderPlus className="h-3.5 w-3.5" /> Manage albums
            </button>
          ) : null}
        </div>

        <div className="mt-4">
          <AlbumStrip
            albums={albums}
            photos={photos}
            selectedId={albumId}
            onSelect={(id) => {
              setAlbumId(id);
              setActiveTag("");
            }}
            showUnfiled={canManage}
          />
        </div>

        <div className="mt-6 flex flex-col gap-3 border border-border bg-card p-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search photos, albums, places"
              aria-label="Search photos"
              className={cn(INPUT, "pl-9")}
            />
          </div>

          {availableTags.length ? (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto lg:max-w-[62%] lg:flex-wrap lg:justify-end">
              <button
                type="button"
                onClick={() => setActiveTag("")}
                className={cn(
                  "shrink-0 rounded-[3px] border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                  activeTag
                    ? "border-border text-foreground/60 hover:border-accent hover:text-accent"
                    : "border-accent bg-accent/10 text-accent"
                )}
              >
                All tags
              </button>
              {availableTags.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveTag(activeTag === label ? "" : label)}
                  className={cn(
                    "shrink-0 rounded-[3px] border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                    activeTag === label
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-foreground/60 hover:border-accent hover:text-accent"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {loading ? (
          <LoadingBlock label="Loading gallery" />
        ) : shown.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((asset, index) => (
              <PhotoTile
                key={asset.id}
                asset={asset}
                playerTags={tagsByMedia[asset.id]}
                canTag={isApproved}
                canManage={canManage}
                onOpen={() => lightbox.openAt(index)}
                onTag={setTagTarget}
                onOrganize={setOrganizeTarget}
                onRemoved={reload}
                onTagFilter={(label) => setActiveTag(label)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyBlock>
              {filtering ? (
                <span className="flex flex-col items-center gap-3">
                  Nothing matches that view yet.
                  <button type="button" onClick={clearFilters} className={BTN.ghost}>
                    Clear filters
                  </button>
                </span>
              ) : (
                "No public photos in this view yet. Check back after the next game day."
              )}
            </EmptyBlock>
          </div>
        )}
      </div>

      <TagPhotoDialog
        open={!!tagTarget}
        onOpenChange={(open) => (open ? null : setTagTarget(null))}
        media={tagTarget}
        players={playerRows.filter((player) => isYearbookListed(player))}
        onDone={reloadTags}
      />

      <BulkPhotoDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        onSaved={() => {
          reload();
          reloadTags();
        }}
      />

      <OrganizePhotoDialog
        open={!!organizeTarget}
        onOpenChange={(open) => (open ? null : setOrganizeTarget(null))}
        asset={organizeTarget}
        albums={albums}
        onSaved={reload}
      />

      <AlbumManager
        open={manageOpen}
        onOpenChange={setManageOpen}
        albums={albums}
        onSaved={() => {
          reloadAlbums();
          reload();
        }}
      />

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={shown.map((asset) =>
          toLightboxPhoto(asset, {
            tag: [asset.album_name, asset.gallery].filter(Boolean).join(" · "),
          })
        )}
      />
    </div>
  );
}