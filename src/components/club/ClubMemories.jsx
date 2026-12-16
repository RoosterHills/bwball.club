import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { useCollection } from "@/hooks/useSiteData";
import Section from "@/components/site/Section";
import { displayPhotoTitle, toLightboxPhoto } from "@/lib/photoTitle";

const STORY_LABEL = {
  community_impact: "Community",
  alumni_spotlight: "Alumni",
  championship: "Championship",
  award: "Award",
  team_history: "Club history",
  fundraiser: "Fundraiser",
};

const MEMORY_CATEGORIES = [
  "championship",
  "celebration",
  "community_service",
  "tradition",
  "alumni",
  "fundraiser",
  "team_photo",
];

const CATEGORY_LABEL = {
  championship: "Championship",
  celebration: "Celebration",
  community_service: "Community",
  tradition: "Tradition",
  alumni: "Alumni",
  fundraiser: "Fundraiser",
  team_photo: "Team photo",
};

const yearOf = (value) => {
  const year = new Date(value || 0).getFullYear();
  return year > 1970 ? String(year) : null;
};

// Club Memories: the organization's living history, assembled from published
// stories and the public photo archive.
export default function ClubMemories({ title, intro, limit = 6 }) {
  const { items: stories } = useCollection("Story", "-story_date");
  const { items: media } = useCollection("MediaAsset", "sort_order");
  const lightbox = usePhotoLightbox();

  const storyCards = stories
    .filter((story) => story.published !== false && story.image)
    .map((story) => ({
      id: `story-${story.id}`,
      image: story.image,
      label: STORY_LABEL[story.kind] || "Club history",
      title: story.title,
      caption: story.summary || "",
      meta: [yearOf(story.story_date), story.person].filter(Boolean).join(" · "),
      to: "/stories",
      kind: "story",
    }));

  const photoCards = media
    .filter(
      (asset) =>
        !asset.archived &&
        asset.image &&
        (!asset.privacy || asset.privacy === "public") &&
        MEMORY_CATEGORIES.includes(asset.category)
    )
    .map((asset) => ({
      id: `media-${asset.id}`,
      image: asset.image,
      label: CATEGORY_LABEL[asset.category] || "Moment",
      title: asset.title,
      caption: asset.caption || "",
      credit: asset.photographer || "",
      meta: [yearOf(asset.created_date), asset.gallery].filter(Boolean).join(" · "),
      to: "/gallery",
      kind: "photo",
    }));

  const cards = [...storyCards, ...photoCards].slice(0, limit);
  if (!cards.length) return null;

  const lightboxPhotos = cards.map((card) =>
    toLightboxPhoto(
      {
        id: card.id,
        image: card.image,
        title: card.title,
        caption: card.caption,
        photographer: card.credit,
        gallery: card.label,
      },
      { tag: [card.label, card.meta].filter(Boolean).join(" · ") }
    )
  );

  return (
    <Section
      eyebrow="Club memories"
      title={title || "Building the archive"}
      intro={
        intro ||
        "Championship moments, community days and the people who built this club. Every season adds a page."
      }
      action={
        <Link
          to="/stories"
          className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
        >
          All stories →
        </Link>
      }
    >
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {cards.map((card, index) => {
          const shownTitle = displayPhotoTitle(card.title, card.label);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => lightbox.openAt(index)}
              className="group relative w-[220px] shrink-0 snap-start overflow-hidden bg-secondary text-left sm:w-[260px]"
              aria-label={`View ${shownTitle}`}
            >
              <span className="block aspect-[4/5] overflow-hidden">
                <Image
                  src={card.image}
                  alt={shownTitle}
                  fittingType="fill"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                />
              </span>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary via-primary/70 to-transparent px-4 pb-4 pt-16 text-primary-foreground">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                  {card.label}
                </span>
                <span className="mt-1.5 block truncate text-sm font-semibold">{shownTitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={lightboxPhotos}
      />
    </Section>
  );
}
