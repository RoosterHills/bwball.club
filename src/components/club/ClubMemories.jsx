import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { useCollection } from "@/hooks/useSiteData";
import Section from "@/components/site/Section";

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

  const storyCards = stories
    .filter((story) => story.published !== false && story.image)
    .map((story) => ({
      id: `story-${story.id}`,
      image: story.image,
      label: STORY_LABEL[story.kind] || "Club history",
      title: story.title,
      meta: [yearOf(story.story_date), story.person].filter(Boolean).join(" · "),
      to: "/stories",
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
      meta: [yearOf(asset.created_date), asset.gallery].filter(Boolean).join(" · "),
      to: "/gallery",
    }));

  const cards = [...storyCards, ...photoCards].slice(0, limit);
  if (!cards.length) return null;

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
        {cards.map((card) => (
          <Link
            key={card.id}
            to={card.to}
            className="group w-[240px] shrink-0 snap-start border border-border bg-card sm:w-[280px]"
          >
            <span className="block aspect-[4/3] overflow-hidden bg-secondary">
              <Image
                src={card.image}
                alt={card.title}
                fittingType="fill"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </span>
            <span className="block px-4 py-3">
              <span className="eyebrow block text-accent">{card.label}</span>
              <span className="mt-1.5 block truncate text-sm font-semibold">{card.title}</span>
              {card.meta ? (
                <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                  {card.meta}
                </span>
              ) : null}
            </span>
          </Link>
        ))}
      </div>
    </Section>
  );
}