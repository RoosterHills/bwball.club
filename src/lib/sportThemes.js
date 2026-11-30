// BW Basketball eagle artwork (transparent PNG, used instead of photography).
const EAGLE_DUNK =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/6ff4d61d1f07a298f351ebbd56444c5a_bw-eagle-dunking.png";
const EAGLE_DRIBBLE =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/efbd9b7b05a71cdbe6e3cbf2d86746e3_bw-eagle-dribbling.png";
const EAGLE_ACTION =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/5085cabb5b744df97123c32abc0c9019_bw-eagle-action.png";

// Dark club palette applied to the basketball pillar only.
export const CLUB_DARK_TOKENS = {
  "--background": "0 0% 4%",
  "--foreground": "40 16% 95%",
  "--card": "0 0% 8%",
  "--card-foreground": "40 16% 95%",
  "--secondary": "0 0% 11%",
  "--secondary-foreground": "40 16% 95%",
  "--muted": "0 0% 12%",
  "--muted-foreground": "40 5% 63%",
  "--border": "0 0% 17%",
  "--input": "0 0% 20%",
};

// Club-level sport identities. Each pillar keeps its own colors, voice, and
// artwork while sitting inside the Big Walnut Ball Club frame.
export const SPORTS = {
  basketball: {
    slug: "basketball",
    name: "Basketball",
    wordmark: "BW Basketball",
    eyebrow: "Basketball · Cardinal & Gold",
    headline: "From First Dribble To Graduation",
    blurb:
      "A development-first basketball program: skill work, film, and coaching that follows every player from their first dribble through graduation.",
    intro:
      "BW Basketball is built for the long game. Players are coached by grade level, measured by growth, and surrounded by families who show up. Energy, development, future, belonging.",
    primary: "#8C1D40",
    accent: "#C9A227",
    onPrimary: "#FFFFFF",
    surface: "#FBF6EE",
    art: { hero: EAGLE_DUNK, action: EAGLE_DRIBBLE, alt: EAGLE_ACTION },
    dark: true,
    tokens: CLUB_DARK_TOKENS,
    tags: ["Development", "Energy", "Future", "Belonging"],
    values: [
      {
        title: "Player development",
        text: "Individual skill work, film sessions, and practice plans built around each grade level.",
      },
      {
        title: "Competitive energy",
        text: "A schedule that tests our teams against the best programs in central Ohio.",
      },
      {
        title: "Future ready",
        text: "Clear pathways into high school and college basketball, with coaches who know the next step.",
      },
      {
        title: "Belonging",
        text: "A locker-room culture where players and families stay part of the program for years.",
      },
    ],
    cta: "Enter basketball",
    registerNote: "Placement is decided by our coaches each fall.",
  },
  baseball: {
    slug: "baseball",
    name: "Baseball",
    wordmark: "NexTec Baseball",
    eyebrow: "Baseball · NexTec",
    headline: "Tradition, Built One Season At A Time",
    blurb:
      "The NexTec Baseball tradition: fundamentals, accountability, and a long-view approach to developing players season after season.",
    intro:
      "NexTec Baseball is where the club started. Practice plans, travel schedules, and coach development built around fundamentals and a legacy that carries from 8U to varsity.",
    primary: "#111111",
    accent: "#C8A04A",
    onPrimary: "#FFFFFF",
    surface: "#F6F4EF",
    crest: "",
    hero:
      "https://media.base44.com/images/public/6af514bbdaf994f78a988023/1e1a99526c8a68f06456a72dc3f16a33_generated_image.png",
    tags: ["Tradition", "Fundamentals", "Legacy", "Growth"],
    values: [
      {
        title: "Tradition",
        text: "Two decades of Big Walnut baseball, carried forward by every team that wears the uniform.",
      },
      {
        title: "Fundamentals",
        text: "Throwing, defense, and at-bats taught the same way at every age level in the program.",
      },
      {
        title: "Legacy",
        text: "Alumni come back to coach, mentor, and set the standard for the next class.",
      },
      {
        title: "Long-term growth",
        text: "Player development tracked across seasons, not just one summer.",
      },
    ],
    cta: "Enter baseball",
    registerNote: "Placement is decided by our coaches each winter.",
  },
};

export const SPORT_LIST = [SPORTS.basketball, SPORTS.baseball];

export const sportBySlug = (slug) => SPORTS[slug] || null;

export function sportVars(sport) {
  if (!sport) return {};
  return {
    "--brand-primary": sport.primary,
    "--brand-on-primary": sport.onPrimary,
    "--brand-accent": sport.accent,
    "--brand-bg": sport.surface,
  };
}