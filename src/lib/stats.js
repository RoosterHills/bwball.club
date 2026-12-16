import {
  formatStatLabel,
  formatStatPickerLabel,
  getFriendlyStatLabel,
  getStatDef,
} from "./statDictionary";

// Canonical statistic catalog. External exports use their own abbreviations, so
// every import is translated into these keys before anything is stored.
export const METRICS = [
  // Baseball — batting
  { key: "avg", label: "Batting Average", short: "AVG", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["avg", "ba", "batting average", "average"] },
  { key: "obp", label: "On Base Percentage", short: "OBP", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["obp", "on base percentage", "on base pct", "on base"] },
  { key: "slg", label: "Slugging", short: "SLG", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["slg", "slugging", "slugging percentage"] },
  { key: "ops", label: "OPS", short: "OPS", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["ops"] },
  { key: "ab", label: "At Bats", short: "AB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["ab", "at bats", "at-bats", "plate appearances"] },
  { key: "h", label: "Hits", short: "H", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["h", "hits", "hit"] },
  { key: "r", label: "Runs Scored", short: "R", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["r", "runs", "runs scored"] },
  { key: "rbi", label: "Runs Batted In", short: "RBI", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["rbi", "rbis", "runs batted in", "runs driven in"] },
  { key: "hr", label: "Home Runs", short: "HR", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["hr", "hrs", "home runs", "home run"] },
  { key: "sb", label: "Stolen Bases", short: "SB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["sb", "sbs", "stolen bases", "steals"] },
  { key: "bb", label: "Base On Balls", short: "BB", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["bb", "walks", "base on balls"] },
  { key: "so", label: "Strikeouts", short: "SO", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["so", "k batting", "strikeouts batting", "batter strikeouts"] },
  // Baseball — pitching
  { key: "era", label: "Earned Run Average", short: "ERA", sport: "baseball", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["era", "earned run average"] },
  { key: "w", label: "Wins", short: "W", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["w", "wins", "pitching wins"] },
  { key: "l", label: "Losses", short: "L", sport: "baseball", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["l", "losses", "pitching losses"] },
  { key: "sv", label: "Saves", short: "SV", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["sv", "saves"] },
  { key: "ip", label: "Innings Pitched", short: "IP", sport: "baseball", aggregate: "sum", decimals: 1, aliases: ["ip", "innings pitched", "innings"] },
  { key: "k", label: "Strikeouts", short: "SO", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["k", "so pitching", "strikeouts", "pitching strikeouts", "ks"] },
  { key: "whip", label: "WHIP", short: "WHIP", sport: "baseball", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["whip"] },
  // Baseball — fielding
  { key: "fpct", label: "Fielding Percentage", short: "FPCT", sport: "baseball", aggregate: "avg", decimals: 3, aliases: ["fpct", "fielding percentage", "fielding pct", "fld"] },
  { key: "a", label: "Assists", short: "A", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["a", "assists", "fielding assists"] },
  { key: "po", label: "Putouts", short: "PO", sport: "baseball", aggregate: "sum", decimals: 0, aliases: ["po", "putouts"] },
  { key: "e", label: "Errors", short: "E", sport: "baseball", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["e", "errors", "fielding errors"] },

  // Basketball
  { key: "ppg", label: "Points Per Game", short: "PPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["ppg", "points per game", "pts per game"] },
  { key: "rpg", label: "Rebounds Per Game", short: "RPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["rpg", "rebounds per game", "reb per game"] },
  { key: "apg", label: "Assists Per Game", short: "APG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["apg", "assists per game", "ast per game"] },
  { key: "spg", label: "Steals Per Game", short: "SPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["spg", "steals per game", "stl per game"] },
  { key: "bpg", label: "Blocks Per Game", short: "BPG", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["bpg", "blocks per game", "blk per game"] },
  { key: "tpg", label: "Turnovers Per Game", short: "TPG", sport: "basketball", aggregate: "avg", decimals: 1, higherBetter: false, aliases: ["tpg", "turnovers per game", "tov per game"] },
  { key: "pts", label: "Points", short: "PTS", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["pts", "points", "total points"] },
  { key: "reb", label: "Rebounds", short: "REB", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["reb", "rebounds", "total rebounds"] },
  { key: "ast", label: "Assists", short: "AST", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["ast", "assists", "total assists"] },
  { key: "stl", label: "Steals", short: "STL", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["stl", "steals", "total steals"] },
  { key: "blk", label: "Blocks", short: "BLK", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["blk", "blocks", "total blocks"] },
  { key: "fg_pct", label: "Field Goal Percentage", short: "FG%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["fg%", "fg pct", "fg", "field goal percentage"] },
  { key: "three_pct", label: "Three Point Percentage", short: "3P%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["3p%", "3p pct", "3pt%", "three point percentage", "three pct"] },
  { key: "ft_pct", label: "Free Throw Percentage", short: "FT%", sport: "basketball", aggregate: "avg", decimals: 1, aliases: ["ft%", "ft pct", "ft", "free throw percentage"] },
  { key: "gp", label: "Games Played", short: "GP", sport: "basketball", aggregate: "sum", decimals: 0, aliases: ["gp", "games", "games played"] },

  // Baseball — plate appearances and production
  { key: "pa", label: "Plate Appearances", short: "PA", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["pa", "plate appearances"] },
  { key: "2b", label: "Doubles", short: "2B", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["2b", "doubles", "double"] },
  { key: "3b", label: "Triples", short: "3B", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["3b", "triples", "triple"] },
  { key: "hbp", label: "Hit By Pitch", short: "HBP", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["hbp", "hit by pitch"] },
  { key: "sf", label: "Sacrifice Flies", short: "SF", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["sf", "sac flies", "sacrifice flies"] },
  { key: "sac", label: "Sacrifice Hits & Bunts", short: "SAC", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["sac", "sh", "sac bunts", "sacrifice bunts", "sacrifice hits"] },
  { key: "gidp", label: "Double Plays Hit Into", short: "GIDP", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["gidp", "dp hit into", "grounded into double play"] },
  { key: "tb", label: "Total Bases", short: "TB", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["tb", "total bases"] },
  { key: "xbh", label: "Extra Base Hits", short: "XBH", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["xbh", "extra base hits"] },
  { key: "roe", label: "Reached On Error", short: "ROE", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["roe", "reached on error"] },
  { key: "fc", label: "Hit Into Fielder's Choice", short: "FC", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["fc", "fielders choice", "fielder's choice"] },
  { key: "qab", label: "Quality At Bats", short: "QAB", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["qab", "quality at bats", "quality at bat"] },
  { key: "qabPct", label: "Quality At Bat Percentage", short: "QAB%", sport: "baseball", category: "batting", aggregate: "avg", decimals: 1, aliases: ["qab%", "qab pct", "quality at bat percentage"] },
  { key: "babip", label: "Batting Average on Balls in Play", short: "BABIP", sport: "baseball", category: "batting", aggregate: "avg", decimals: 3, aliases: ["babip"] },
  { key: "risp", label: "Average with Runners in Scoring Position", short: "RISP", sport: "baseball", category: "situational", aggregate: "avg", decimals: 3, aliases: ["risp", "avg risp", "risp avg", "scoring position average"] },
  { key: "twoOutRbi", label: "Two-Out RBI", short: "2OUT RBI", sport: "baseball", category: "situational", aggregate: "sum", decimals: 0, aliases: ["2 out rbi", "two out rbi", "2out rbi"] },
  { key: "1b", label: "Singles", short: "1B", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["1b", "singles", "single"] },
  { key: "kLooking", label: "Strikeouts Looking", short: "K-L", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["k-l", "kl", "strikeouts looking"] },
  { key: "ps", label: "Pitches Seen", short: "PS", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["ps", "pitches seen"] },
  { key: "psPa", label: "Pitches per Plate Appearance", short: "PS/PA", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, aliases: ["ps/pa", "pspa", "pitches per plate appearance", "pitches seen per plate appearance"] },
  { key: "2s3", label: "3+ Pitches After 2 Strikes", short: "2S+3", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["2s+3", "2s3", "3 pitches after 2 strikes"] },
  { key: "2s3Pct", label: "3+ Pitches After 2 Strikes %", short: "2S+3%", sport: "baseball", category: "batting", aggregate: "avg", decimals: 1, aliases: ["2s+3%", "2s3%", "2s3pct"] },
  { key: "6", label: "6+ Pitch Plate Appearances", short: "6+", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["6+", "6 plus", "plate appearances with 6 pitches"] },
  { key: "6Pct", label: "6+ Pitch Plate Appearance %", short: "6+%", sport: "baseball", category: "batting", aggregate: "avg", decimals: 1, aliases: ["6+%", "6pct"] },
  { key: "3", label: "3-or-Fewer Pitch At-Bats", short: "<3", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["<3", "3 or fewer", "at bats with 3 or fewer pitches"] },
  { key: "3Pct", label: "3-or-Fewer Pitch At-Bat %", short: "<3%", sport: "baseball", category: "batting", aggregate: "avg", decimals: 1, aliases: ["<3%", "3pct"] },
  { key: "bbK", label: "Walks per Strikeout", short: "BB/K", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, aliases: ["bb/k", "bbk", "walks per strikeout"] },
  { key: "paBb", label: "Plate Appearances per Walk", short: "PA/BB", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["pa/bb", "pabb", "plate appearances per walk"] },
  { key: "abHr", label: "At-Bats per Home Run", short: "AB/HR", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["ab/hr", "abhr", "at bats per home run"] },
  { key: "paGp", label: "Plate Appearances per Game", short: "PA/GP", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, aliases: ["pa/gp", "pagp", "plate appearances per game"] },
  { key: "abGp", label: "At-Bats per Game", short: "AB/GP", sport: "baseball", category: "batting", aggregate: "avg", decimals: 2, aliases: ["ab/gp", "abgp", "at bats per game"] },
  { key: "hhb", label: "Hard-Hit Balls", short: "HHB", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["hhb", "hard hit balls"] },
  { key: "ci", label: "Catcher's Interference", short: "CI", sport: "baseball", category: "batting", aggregate: "sum", decimals: 0, aliases: ["ci", "catchers interference", "catcher's interference"] },
  { key: "gitp", label: "Hit into Triple Play", short: "GITP", sport: "baseball", category: "situational", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["gitp", "hit into triple play", "triple plays hit into"] },

  // Baseball — base running
  { key: "cs", label: "Caught Stealing", short: "CS", sport: "baseball", category: "running", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["cs", "caught stealing"] },
  { key: "sbPct", label: "Stolen Base Percentage", short: "SB%", sport: "baseball", category: "running", aggregate: "avg", decimals: 1, aliases: ["sb%", "sb pct", "stolen base percentage"] },
  { key: "pik", label: "Picked Off", short: "PIK", sport: "baseball", category: "running", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["pik", "picked off"] },

  // Baseball — pitching
  { key: "app", label: "Games Pitched", short: "GP", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["app", "appearances", "games pitched", "pitching appearances"] },
  { key: "gs", label: "Games Started", short: "GS", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["gs", "games started", "starts"] },
  { key: "er", label: "Earned Runs", short: "ER", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["er", "earned runs"] },
  { key: "hitsAllowed", label: "Hits Allowed", short: "H", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["hits allowed", "ha", "pitching hits"] },
  { key: "runsAllowed", label: "Runs Allowed", short: "R", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["runs allowed", "ra", "pitching runs"] },
  { key: "walksAllowed", label: "Walks Allowed", short: "BB", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["walks allowed", "bba", "pitching walks"] },
  { key: "bs", label: "Blown Saves", short: "BS", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["bs", "blown saves"] },
  { key: "hld", label: "Holds", short: "HLD", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["hld", "holds"] },
  { key: "cg", label: "Complete Games", short: "CG", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["cg", "complete games"] },
  { key: "pitches", label: "Total Pitches", short: "#P", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["pitches", "pitch count", "np", "total pitches"] },
  { key: "strikes", label: "Strikes Thrown", short: "S", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["strikes", "strike"] },
  { key: "strikePct", label: "Strike Percentage", short: "STRIKE%", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["strike%", "strike pct", "strike percentage"] },
  { key: "k9", label: "Strikeouts per Nine", short: "K/9", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["k/9", "k9", "k per 9"] },
  { key: "bb9", label: "Walks per Nine", short: "BB/9", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, higherBetter: false, aliases: ["bb/9", "bb9", "walks per 9"] },
  { key: "baa", label: "Opponent Batting Average", short: "BAA", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 3, higherBetter: false, aliases: ["baa", "avg against", "batting average against", "opponent batting average"] },
  { key: "fip", label: "Fielding Independent Pitching", short: "FIP", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 2, higherBetter: false, aliases: ["fip"] },
  { key: "bf", label: "Batters Faced", short: "BF", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["bf", "batters faced", "total batters faced"] },
  { key: "svo", label: "Save Opportunities", short: "SVO", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["svo", "save opportunities"] },
  { key: "svPct", label: "Save Percentage", short: "SV%", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["sv%", "sv pct", "save percentage"] },
  { key: "hitBatters", label: "Hit Batters", short: "HBP", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["hit batters", "hb", "hitbatters"] },
  { key: "lob", label: "Runners Left On Base", short: "LOB", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["lob", "runners left on base", "left on base"] },
  { key: "bk", label: "Balks", short: "BK", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["bk", "balks", "balk"] },
  { key: "pikP", label: "Runners Picked Off", short: "PIK", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, aliases: ["runners picked off", "pickoffs"] },
  { key: "sbaPct", label: "Stolen Bases Allowed Percentage", short: "SB%", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, higherBetter: false, aliases: ["sb% allowed", "sba pct", "stolen bases allowed percentage"] },
  { key: "wp", label: "Wild Pitches", short: "WP", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["wp", "wild pitches"] },
  { key: "kLookingP", label: "Strikeouts Looking", short: "K-L", sport: "baseball", category: "pitching", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["kl pitching", "strikeouts looking pitching"] },
  { key: "mphFb", label: "Fastball Average Velocity", short: "MPHFB", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphfb", "fastball velocity", "fb velo"] },
  { key: "mphCt", label: "Cutter Average Velocity", short: "MPHCT", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphct", "cutter velocity"] },
  { key: "mphCb", label: "Curveball Average Velocity", short: "MPHCB", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphcb", "curveball velocity"] },
  { key: "mphSl", label: "Slider Average Velocity", short: "MPHSL", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphsl", "slider velocity"] },
  { key: "mphCh", label: "Changeup Average Velocity", short: "MPHCH", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphch", "changeup velocity"] },
  { key: "mphOs", label: "Offspeed Average Velocity", short: "MPHOS", sport: "baseball", category: "pitching", aggregate: "avg", decimals: 1, aliases: ["mphos", "offspeed velocity"] },

  // Baseball — fielding
  { key: "tc", label: "Total Chances", short: "TC", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, aliases: ["tc", "total chances"] },
  { key: "dp", label: "Double Plays", short: "DP", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, aliases: ["dp", "double plays"] },
  { key: "tp", label: "Triple Plays", short: "TP", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, aliases: ["tp", "triple plays"] },
  { key: "pb", label: "Passed Balls", short: "PB", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["pb", "passed balls"] },
  { key: "sba", label: "Stolen Bases Allowed", short: "SB", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, higherBetter: false, aliases: ["sba", "stolen bases allowed"] },
  { key: "csField", label: "Runners Caught Stealing", short: "CS", sport: "baseball", category: "fielding", aggregate: "sum", decimals: 0, aliases: ["runners caught stealing", "caught stealing by catcher"] },
  { key: "innFielded", label: "Innings in the Field", short: "INN", sport: "baseball", category: "positional", aggregate: "sum", decimals: 1, aliases: ["innings fielded", "inn", "def innings"] },

  // Baseball — advanced contact metrics
  { key: "hardHitPct", label: "Hard Hit Percentage", short: "HARD%", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["hard hit%", "hard hit pct", "hard hit percentage", "hardhit%"] },
  { key: "lineDrivePct", label: "Line Drive Percentage", short: "LD%", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["line drive%", "ld%", "line drive percentage"] },
  { key: "flyBallPct", label: "Fly Ball Percentage", short: "FB%", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["fly ball%", "fb%", "fly ball percentage"] },
  { key: "groundBallPct", label: "Ground Ball Percentage", short: "GB%", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["ground ball%", "gb%", "ground ball percentage"] },
  { key: "barrelPct", label: "Barrel Percentage", short: "BRRL%", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["barrel%", "barrel percentage"] },
  { key: "exitVelo", label: "Average Exit Velocity", short: "EV", sport: "baseball", category: "advanced", aggregate: "avg", decimals: 1, aliases: ["exit velo", "exit velocity", "ev"] },
];

const normalizeToken = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/%/g, " pct ")
    .replace(/[^a-z0-9]+/g, "")
    .trim();

// Stat groups, in the order a stat sheet reads. Unknown imported columns keep
// their own normalized key and fall into "other" instead of being dropped.
export const STAT_CATEGORIES = [
  { key: "batting", label: "Batting" },
  { key: "pitching", label: "Pitching" },
  { key: "fielding", label: "Fielding" },
  { key: "running", label: "Base Running" },
  { key: "situational", label: "Situational" },
  { key: "advanced", label: "Advanced Metrics" },
  { key: "positional", label: "Positional Metrics" },
  { key: "scoring", label: "Scoring" },
  { key: "shooting", label: "Shooting" },
  { key: "defense", label: "Defense" },
  { key: "other", label: "Other" },
];

const CATEGORY_MAP = {
  avg: "batting",
  obp: "batting",
  slg: "batting",
  ops: "batting",
  ab: "batting",
  h: "batting",
  r: "batting",
  rbi: "batting",
  hr: "batting",
  bb: "batting",
  so: "batting",
  sb: "running",
  era: "pitching",
  w: "pitching",
  l: "pitching",
  sv: "pitching",
  ip: "pitching",
  k: "pitching",
  whip: "pitching",
  fpct: "fielding",
  a: "fielding",
  po: "fielding",
  e: "fielding",
  ppg: "scoring",
  pts: "scoring",
  ast: "scoring",
  apg: "scoring",
  reb: "defense",
  rpg: "defense",
  stl: "defense",
  spg: "defense",
  blk: "defense",
  bpg: "defense",
  tpg: "defense",
  fg_pct: "shooting",
  three_pct: "shooting",
  ft_pct: "shooting",
};

export const METRIC_BY_KEY = Object.fromEntries(
  METRICS.map((metric) => [
    metric.key,
    metric.category ? metric : { ...metric, category: CATEGORY_MAP[metric.key] || "other" },
  ])
);

export const CATEGORY_LABEL = Object.fromEntries(STAT_CATEGORIES.map((c) => [c.key, c.label]));

// A club can rename any statistic without touching code. Saved StatLabel rows
// override the catalog for every profile, card, record book and leaderboard.
let labelOverrides = {};

export function applyStatLabelOverrides(rows = []) {
  const next = {};
  rows.forEach((row) => {
    const key = String(row?.key || "").trim();
    if (!key) return;
    next[key] = {
      label: String(row.label || "").trim(),
      short: String(row.short || "").trim(),
    };
  });
  labelOverrides = next;
}

// Admin override first, then parent-friendly dictionary, then catalog, then raw key.
// Optional category disambiguates shared GameChanger codes (H, R, GP, SB, …).
export const labelFor = (key, fallback = "", options = {}) => {
  const category = typeof options === "string" ? options : options?.category;
  return (
    labelOverrides[key]?.label ||
    getStatDef(key, { category }).friendlyLabel ||
    METRIC_BY_KEY[key]?.label ||
    fallback ||
    key
  );
};

export const shortFor = (key, fallback = "", options = {}) => {
  const category = typeof options === "string" ? options : options?.category;
  return (
    labelOverrides[key]?.short ||
    getStatDef(key, { category }).shortLabel ||
    METRIC_BY_KEY[key]?.short ||
    fallback ||
    key
  );
};

export { formatStatLabel, formatStatPickerLabel, getFriendlyStatLabel, getStatDef };

export const categoryFor = (key) => METRIC_BY_KEY[key]?.category || "other";

const ALIAS_INDEX = (() => {
  const index = {};
  Object.values(METRIC_BY_KEY).forEach((metric) => {
    [metric.short, metric.label, metric.key, ...(metric.aliases || [])].forEach((alias) => {
      const token = normalizeToken(alias);
      if (token && !index[token]) index[token] = metric;
    });
  });
  return index;
})();

export const metricFor = (text) => ALIAS_INDEX[normalizeToken(text)] || null;

export function metricsForSport(sportSlug) {
  const slug = String(sportSlug || "").toLowerCase();
  if (!slug) return METRICS;
  return METRICS.filter((m) => m.sport === slug || m.sport === "both");
}

export const metricLabel = (key) => labelFor(key);

// "AVG: .342" → { key: "avg", label: "Batting Average", value: ".342" }
export function parseMetrics(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(":");
      const rawLabel = at === -1 ? "" : line.slice(0, at).trim();
      const value = at === -1 ? line : line.slice(at + 1).trim();
      const metric = metricFor(rawLabel);
      return {
        key: metric?.key || normalizeToken(rawLabel) || normalizeToken(value),
        label: labelFor(metric?.key, rawLabel || value),
        short: shortFor(metric?.key, rawLabel),
        value,
        numeric: Number(String(value).replace(/[^0-9.\-]/g, "")),
        metric,
      };
    });
}

export const numericValue = (value) => {
  const parsed = Number(String(value ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isNaN(parsed) ? null : parsed;
};

const isPercentMetric = (metric) =>
  String(metric.short || "").includes("%") ||
  String(metric.label || "").includes("%") ||
  /Pct$/.test(metric.key || "");

// Never more than two decimals outside the baseball rate stats, and no trailing
// noise: 92.31%, 3.14, 1.27, .412.
const trimNumber = (value, maxDecimals) => {
  const fixed = Number(value).toFixed(maxDecimals);
  return fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
};

export function formatMetricValue(entry) {
  const { metric, value, numeric } = entry;
  if (numeric === null || Number.isNaN(numeric)) return value;

  // Columns the catalog does not know are still shown, but never with the long
  // float tail that summing seasons produces: 1.5033423 reads as 1.5.
  if (!metric) {
    const text = trimNumber(numeric, 2);
    return String(value).includes("%") ? `${text}%` : text;
  }

  if (isPercentMetric(metric)) {
    const percent =
      Math.abs(numeric) < 1 && !String(value).includes("%") ? numeric * 100 : numeric;
    return `${trimNumber(percent, 2)}%`;
  }
  if (metric.decimals === 0) return String(Math.round(numeric));
  if (metric.decimals >= 3) {
    // Baseball rate stats read without a leading zero: .412, .367, .285.
    const fixed = numeric.toFixed(3);
    if (fixed.startsWith("0.")) return fixed.slice(1);
    if (fixed.startsWith("-0.")) return `-${fixed.slice(2)}`;
    return fixed;
  }
  return trimNumber(numeric, Math.min(metric.decimals || 2, 2));
}

const BLANK_VALUE = /^(|n\/?a|na|-|—|null|\.?0{1,4})$/i;

// A category only appears when the athlete actually recorded something in it:
// all zero, blank or N/A means the whole group stays hidden.
export const isMeaningful = (entry) => {
  if (entry.numeric !== null && !Number.isNaN(entry.numeric)) return entry.numeric !== 0;
  return !BLANK_VALUE.test(String(entry.value ?? "").trim());
};

export const categoryHasData = (entries = []) => entries.some(isMeaningful);

// Every stored field, whether it arrived as a structured import or as a metrics
// line. Structured imports keep the source column name alongside the value.
export function statEntries(stat) {
  if (stat?.fields) {
    try {
      const parsed = JSON.parse(stat.fields);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((field) => {
          const category = field.category || categoryFor(field.key);
          return {
            key: field.key,
            label: labelFor(field.key, field.label, { category }),
            short: shortFor(field.key, field.short || field.label, { category }),
            value: String(field.value ?? ""),
            numeric: numericValue(field.value),
            metric: METRIC_BY_KEY[field.key] || null,
            category,
            source: field.source || "",
          };
        });
      }
    } catch {
      // fall through to the metrics text
    }
  }
  return parseMetrics(stat?.metrics);
}

// Career line: counting stats add up, rate stats are averaged across seasons.
export function buildCareer(stats = []) {
  const buckets = {};
  stats.forEach((stat) => {
    statEntries(stat).forEach((entry) => {
      if (entry.numeric === null || Number.isNaN(entry.numeric)) return;
      const key = entry.key;
      if (!buckets[key]) {
        buckets[key] = {
          key,
          label: entry.label,
          metric: entry.metric,
          category: entry.category || categoryFor(key),
          total: 0,
          seasons: 0,
        };
      }
      buckets[key].total += entry.numeric;
      buckets[key].seasons += 1;
    });
  });

  return Object.values(buckets)
    .map((bucket) => {
      const aggregate = bucket.metric?.aggregate || "sum";
      const value = aggregate === "avg" ? bucket.total / bucket.seasons : bucket.total;
      return {
        key: bucket.key,
        label: bucket.label,
        metric: bucket.metric,
        category: bucket.category,
        value,
        formatted: formatMetricValue({
          metric: bucket.metric,
          value: String(value),
          numeric: value,
        }),
      };
    })
    .sort((a, b) => (a.metric?.short || a.label).localeCompare(b.metric?.short || b.label));
}

// Team rank for every metric the player has, per season. Needs the whole team's
// season rows, so it compares like with like.
export function computeRanks(teamStats = [], playerId) {
  const bySeason = {};
  teamStats.forEach((stat) => {
    const key = stat.season || "";
    if (!bySeason[key]) bySeason[key] = [];
    bySeason[key].push(stat);
  });

  const result = {};
  Object.entries(bySeason).forEach(([season, rows]) => {
    const mine = rows.find((row) => row.player === playerId);
    if (!mine) return;
    const table = {};
    statEntries(mine).forEach((entry) => {
      const values = rows
        .map((row) => {
          const found = statEntries(row).find((x) => x.key === entry.key);
          return found ? { player: row.player, value: found.numeric } : null;
        })
        .filter((v) => v && v.value !== null && !Number.isNaN(v.value));
      if (values.length < 2) return;
      const lowerIsBetter = entry.metric?.higherBetter === false;
      values.sort((a, b) => (lowerIsBetter ? a.value - b.value : b.value - a.value));
      const rank = values.findIndex((v) => v.player === playerId) + 1;
      if (rank > 0) table[entry.key] = { rank, of: values.length };
    });
    result[season] = table;
  });
  return result;
}