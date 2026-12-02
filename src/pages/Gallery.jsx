import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Tag, Upload } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import ClubWatermarks from "@/components/sport/ClubWatermarks";
import TagPhotoDialog from "@/components/players/TagPhotoDialog";
import BulkPhotoDialog from "@/components/players/BulkPhotoDialog";
import RemovePhotoButton from "@/components/gallery/RemovePhotoButton";
import { BTN } from "@/lib/styles";

const CATEGORY_LABEL = {
  team_photo: "Team photos",
  championship: "Championships",
  community_service: "Community service",
  fundraiser: "Fundraisers",
  practice: "Practices",
  celebration: "Celebrations",
  tradition: "Traditions",
  alumni: "Alumni",
  gallery: "Galleries",
  banner: "Highlights",
  general: "Moments",
};

export default function Gallery() {
  const { items, loading, reload } = useCollection("MediaAsset", "sort_order");
  const { isApproved, isAdmin } = useMembership();
  const { items: tags, reload: reloadTags } = useCollection("PlayerPhotoTag", "-created_date");
  const { items: players } = useCollection("Player", "sort_order");
  const [filter, setFilter] = useState("all");
  const [tagTarget, setTagTarget] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const tagsByMedia = useMemo(() => {
    const map = {};
    tags
      .filter((tag) => tag.status === "approved" && tag.media)
      .forEach((tag) => {
        map[tag.media] = [...(map[tag.media] || []), tag];
      });
    return map;
  }, [tags]);

  const photos = useMemo(
    () =>
      items.filter(
        (asset) =>
          !asset.archived &&
          (!asset.privacy || asset.privacy === "public") &&
          asset.image
      ),
    [items]
  );

  const categories = useMemo(() => {
    const seen = new Set(photos.map((p) => p.category).filter(Boolean));
    return Array.from(seen);
  }, [photos]);

  const shown = filter === "all" ? photos : photos.filter((p) => p.category === filter);

  return (
    <div>
      <div className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="stitch absolute inset-0 opacity-40" aria-hidden="true" />
        <ClubWatermarks opacity={0.14} />
        <div className="shell relative py-10 sm:py-14">
          <p className="eyebrow text-accent">Public highlights</p>
          <h1 className="display mt-3 text-4xl leading-[0.95] sm:text-5xl">
            Our seasons, in pictures
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/60">
            Championships, tournament wins, practices, community service days, fundraisers and the
            traditions that hold this program together. Everything here is shared by the
            organization for the whole community — team galleries and family information stay behind
            a member login.
          </p>
        </div>
      </div>

      <div className="shell py-8 sm:py-10">
        {isApproved ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">Upload photos to the gallery</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Club members can upload a whole album, pick the team and season, then tag athletes
                from the roster. Every tagged photo also lands in that athlete's collection,
                recruiting page and card builder. The club admins are notified of every batch.
              </p>
            </div>
            <button type="button" onClick={() => setBulkOpen(true)} className={BTN.accent}>
              <Upload className="h-3.5 w-3.5" /> Add photos
            </button>
          </div>
        ) : null}

        {categories.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={
                filter === "all"
                  ? "border border-primary bg-primary px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
                  : "border border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70 hover:border-accent hover:text-accent"
              }
            >
              Everything
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilter(category)}
                className={
                  filter === category
                    ? "border border-primary bg-primary px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground"
                    : "border border-border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70 hover:border-accent hover:text-accent"
                }
              >
                {CATEGORY_LABEL[category] || category}
              </button>
            ))}
          </div>
        ) : null}

        {loading ? (
          <LoadingBlock label="Loading gallery" />
        ) : shown.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((asset) => (
              <figure key={asset.id} className="lift overflow-hidden border border-border bg-card">
                <div className="aspect-[4/3] overflow-hidden bg-secondary">
                  <Image
                    src={asset.image}
                    alt={asset.title}
                    fittingType="fill"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="p-4">
                  <p className="text-sm font-semibold leading-tight">{asset.title}</p>
                  {asset.caption ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{asset.caption}</p>
                  ) : null}
                  {asset.gallery ||
                  asset.tournament ||
                  asset.location ||
                  asset.event_name ||
                  asset.photographer ? (
                    <p className="eyebrow mt-2 text-muted-foreground/70">
                      {[asset.gallery, asset.event_name, asset.tournament, asset.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ) : null}
                  {asset.photographer ? (
                    <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
                      Photo · {asset.photographer}
                    </p>
                  ) : null}

                  {tagsByMedia[asset.id]?.length ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {tagsByMedia[asset.id].map((tag) => (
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

                  {isApproved || isAdmin ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                      {isApproved ? (
                        <button
                          type="button"
                          onClick={() => setTagTarget(asset)}
                          className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-accent"
                        >
                          <Tag className="h-3 w-3" /> I'm in this photo
                        </button>
                      ) : null}
                      {isAdmin ? <RemovePhotoButton asset={asset} onRemoved={reload} /> : null}
                    </div>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyBlock>
              No public photos in this view yet. Check back after the next game day.
            </EmptyBlock>
          </div>
        )}
      </div>

      <TagPhotoDialog
        open={!!tagTarget}
        onOpenChange={(open) => (open ? null : setTagTarget(null))}
        media={tagTarget}
        players={players.filter((player) => player.active !== false)}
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
    </div>
  );
}