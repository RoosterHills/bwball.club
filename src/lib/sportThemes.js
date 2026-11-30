// BW Basketball eagle artwork (transparent PNG, used instead of photography).
const EAGLE_DUNK =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/6ff4d61d1f07a298f351ebbd56444c5a_bw-eagle-dunking.png";
const EAGLE_DRIBBLE =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/efbd9b7b05a71cdbe6e3cbf2d86746e3_bw-eagle-dribbling.png";
const EAGLE_ACTION =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/5085cabb5b744df97123c32abc0c9019_bw-eagle-action.png";

// BW Baseball crest: the division's official mark, used everywhere baseball appears.
const EAGLE_CREST =
  "https://base44.app/api/apps/6af514bbdaf994f78a988023/files/mp/public/6af514bbdaf994f78a988023/21e7358a552bc9ec1c6c4ef3fb1a2a68_bw-baseball-crest.png";

// Division fields. Both pillars run dark; each has its own surface.
export const CARDINAL_FIELD = "linear-gradient(150deg,#8C1D40 0%,#4d0f1f 45%,#0a0a0c 100%)";
export const NAVY_FIELD = "linear-gradient(150deg,#123249 0%,#0a1a26 52%,#05080a 100%)";

// Dark club palette applied to the basketball pillar.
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

// Dark club palette applied to the baseball pillar: navy, matte black, gold.
export const BASEBALL_DARK_TOKENS = {
  "--background": "205 32% 5%",
  "--foreground": "40 20% 94%",
  "--card": "205 26% 8%",
  "--card-foreground": "40 20% 94%",
  "--secondary": "205 24% 11%",
  "--secondary-foreground": "40 20% 94%",
  "--muted": "205 20% 13%",
  "--muted-foreground": "40 8% 64%",
  "--border": "205 18% 18%",
  "--input": "205 18% 21%",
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
    surface: "#120a0c",
    art: { hero: EAGLE_DUNK, action: EAGLE_DRIBBLE, alt: EAGLE_ACTION },
    mark: { src: EAGLE_DRIBBLE, bg: CARDINAL_FIELD, mode: "art" },
    dark: true,
    tokens: CLUB_DARK_TOKENS,
    spotline: "You belong here.",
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
    wordmark: "BW Baseball",
    eyebrow: "Baseball · Navy & Gold",
    headline: "Tradition, Built One Season At A Time",
    blurb:
      "The oldest chapter in the club: two teams, one standard. Fundamentals, accountability, and a long view of player development.",
    intro:
      "Big Walnut Baseball is where the club started. Fundamentals are taught the same way from middle school through high school, players answer to the program before the scoreboard, and alumni come back to hold the standard. Legacy, discipline, growth.",
    primary: "#123249",
    accent: "#C8A04A",
    onPrimary: "#FFFFFF",
    surface: "#0b1620",
    art: { hero: EAGLE_CREST, action: EAGLE_CREST, alt: EAGLE_CREST },
    mark: { src: EAGLE_CREST, bg: NAVY_FIELD, mode: "crest", frame: "#C8A04A" },
    crest: EAGLE_CREST,
    dark: true,
    tokens: BASEBALL_DARK_TOKENS,
    spotline: "Established on standards.",
    tags: ["Tradition", "Standards", "Accountability", "Development"],
    values: [
      {
        title: "Tradition",
        text: "Two decades of Big Walnut baseball, carried forward by every team that wears the uniform.",
      },
      {
        title: "Standards",
        text: "The same expectations for how we practice, travel, and represent the club at every age level.",
      },
      {
        title: "Accountability",
        text: "Players are held to the program first. Effort, attitude, and preparation are not optional.",
      },
      {
        title: "Long-term development",
        text: "Player growth is tracked across seasons, not judged on one summer.",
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