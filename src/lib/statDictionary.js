/**
 * Parent-friendly labels and tips for GameChanger + basketball stats.
 * Display only — importer keys and PlayerStat storage stay unchanged.
 *
 * Shared GameChanger codes (H, R, GP, SB, …) map to distinct storage keys by
 * category. Prefer looking up by storage key; pass { category } when resolving
 * a raw code from a CSV header or tip context.
 */

const BOTH = "both";
const BB = "baseball";
const BK = "basketball";

/** @typedef {"batting"|"pitching"|"fielding"|"running"|"situational"|"advanced"|"positional"|"scoring"|"shooting"|"defense"|"other"} StatCategory */

/**
 * @typedef {{
 *   code: string,
 *   shortLabel: string,
 *   friendlyLabel: string,
 *   description: string,
 *   sport: "baseball"|"basketball"|"both",
 *   category: StatCategory,
 * }} StatDefBody
 */

/** @type {Record<string, StatDefBody>} */
export const STAT_DICTIONARY = {
  // ── Basketball ──────────────────────────────────────────────────────────
  ppg: {
    code: "PPG",
    shortLabel: "PPG",
    friendlyLabel: "Points Per Game",
    description: "Average points scored each game.",
    sport: BK,
    category: "scoring",
  },
  pts: {
    code: "PTS",
    shortLabel: "PTS",
    friendlyLabel: "Total Points",
    description: "Total points scored across the season.",
    sport: BK,
    category: "scoring",
  },
  apg: {
    code: "APG",
    shortLabel: "APG",
    friendlyLabel: "Assists Per Game",
    description: "Average passes that led directly to a teammate’s basket each game.",
    sport: BK,
    category: "scoring",
  },
  ast: {
    code: "AST",
    shortLabel: "AST",
    friendlyLabel: "Assists",
    description: "Passes that led directly to a teammate’s basket.",
    sport: BK,
    category: "scoring",
  },
  rpg: {
    code: "RPG",
    shortLabel: "RPG",
    friendlyLabel: "Rebounds Per Game",
    description: "Average rebounds grabbed each game.",
    sport: BK,
    category: "defense",
  },
  reb: {
    code: "REB",
    shortLabel: "REB",
    friendlyLabel: "Rebounds",
    description: "Times the athlete recovered the ball after a missed shot.",
    sport: BK,
    category: "defense",
  },
  spg: {
    code: "SPG",
    shortLabel: "SPG",
    friendlyLabel: "Steals Per Game",
    description: "Average steals each game.",
    sport: BK,
    category: "defense",
  },
  stl: {
    code: "STL",
    shortLabel: "STL",
    friendlyLabel: "Steals",
    description: "Times the athlete took the ball from an opponent.",
    sport: BK,
    category: "defense",
  },
  bpg: {
    code: "BPG",
    shortLabel: "BPG",
    friendlyLabel: "Blocks Per Game",
    description: "Average blocked shots each game.",
    sport: BK,
    category: "defense",
  },
  blk: {
    code: "BLK",
    shortLabel: "BLK",
    friendlyLabel: "Blocks",
    description: "Shots stopped before they reached the basket.",
    sport: BK,
    category: "defense",
  },
  tpg: {
    code: "TPG",
    shortLabel: "TPG",
    friendlyLabel: "Turnovers Per Game",
    description: "Average times possession was lost each game. Lower is better.",
    sport: BK,
    category: "defense",
  },
  fg_pct: {
    code: "FG%",
    shortLabel: "FG%",
    friendlyLabel: "Field Goal %",
    description: "Percentage of shots made from the field (2s and 3s).",
    sport: BK,
    category: "shooting",
  },
  three_pct: {
    code: "3P%",
    shortLabel: "3P%",
    friendlyLabel: "Three-Point %",
    description: "Percentage of three-point shots made.",
    sport: BK,
    category: "shooting",
  },
  ft_pct: {
    code: "FT%",
    shortLabel: "FT%",
    friendlyLabel: "Free Throw %",
    description: "Percentage of free throws made.",
    sport: BK,
    category: "shooting",
  },
  efg_pct: {
    code: "eFG%",
    shortLabel: "eFG%",
    friendlyLabel: "Effective Field Goal %",
    description: "Shooting percentage that gives extra credit for three-pointers.",
    sport: BK,
    category: "shooting",
  },
  ast_to: {
    code: "AST/TO",
    shortLabel: "A/TO",
    friendlyLabel: "Assist-to-Turnover Ratio",
    description: "Assists divided by turnovers. Higher means cleaner decision-making.",
    sport: BK,
    category: "scoring",
  },

  // ── Batting (GameChanger legend — 26) ───────────────────────────────────
  gp: {
    code: "GP",
    shortLabel: "GP",
    friendlyLabel: "Games Played",
    description: "Games the athlete appeared in during the season.",
    sport: BOTH,
    category: "batting",
  },
  pa: {
    code: "PA",
    shortLabel: "PA",
    friendlyLabel: "Plate Appearances",
    description: "Every time the athlete completed a turn at the plate.",
    sport: BB,
    category: "batting",
  },
  ab: {
    code: "AB",
    shortLabel: "AB",
    friendlyLabel: "At Bats",
    description: "Official plate appearances that count toward batting average.",
    sport: BB,
    category: "batting",
  },
  avg: {
    code: "AVG",
    shortLabel: "AVG",
    friendlyLabel: "Batting Average",
    description: "Hits divided by at-bats. How often the athlete gets a hit.",
    sport: BB,
    category: "batting",
  },
  obp: {
    code: "OBP",
    shortLabel: "OBP",
    friendlyLabel: "On-Base Percentage",
    description: "How often the athlete reaches base by hit, walk, or hit-by-pitch.",
    sport: BB,
    category: "batting",
  },
  ops: {
    code: "OPS",
    shortLabel: "OPS",
    friendlyLabel: "On-Base + Slugging %",
    description: "On-base percentage plus slugging percentage.",
    sport: BB,
    category: "batting",
  },
  slg: {
    code: "SLG",
    shortLabel: "SLG",
    friendlyLabel: "Slugging Percentage",
    description: "Total bases per at-bat. Rewards extra-base hits.",
    sport: BB,
    category: "batting",
  },
  h: {
    code: "H",
    shortLabel: "H",
    friendlyLabel: "Hits",
    description: "Times the athlete reached base safely on a hit.",
    sport: BB,
    category: "batting",
  },
  "1b": {
    code: "1B",
    shortLabel: "1B",
    friendlyLabel: "Singles",
    description: "Hits that stopped at first base.",
    sport: BB,
    category: "batting",
  },
  "2b": {
    code: "2B",
    shortLabel: "2B",
    friendlyLabel: "Doubles",
    description: "Hits that reached second base.",
    sport: BB,
    category: "batting",
  },
  "3b": {
    code: "3B",
    shortLabel: "3B",
    friendlyLabel: "Triples",
    description: "Hits that reached third base.",
    sport: BB,
    category: "batting",
  },
  hr: {
    code: "HR",
    shortLabel: "HR",
    friendlyLabel: "Home Runs",
    description: "Hits that cleared the fence or circled the bases for a score.",
    sport: BB,
    category: "batting",
  },
  rbi: {
    code: "RBI",
    shortLabel: "RBI",
    friendlyLabel: "Runs Batted In",
    description: "Runs that scored as a direct result of the athlete’s plate appearance.",
    sport: BB,
    category: "batting",
  },
  r: {
    code: "R",
    shortLabel: "R",
    friendlyLabel: "Runs Scored",
    description: "Times the athlete crossed home plate to score.",
    sport: BB,
    category: "batting",
  },
  bb: {
    code: "BB",
    shortLabel: "BB",
    friendlyLabel: "Walks",
    description: "Base on balls (walks).",
    sport: BB,
    category: "batting",
  },
  so: {
    code: "SO",
    shortLabel: "SO",
    friendlyLabel: "Strikeouts",
    description: "Times the athlete was retired on strikes. Lower is usually better for hitters.",
    sport: BB,
    category: "batting",
  },
  kLooking: {
    code: "K-L",
    shortLabel: "K-L",
    friendlyLabel: "Strikeouts Looking",
    description: "Strikeouts where the athlete did not swing at strike three.",
    sport: BB,
    category: "batting",
  },
  hbp: {
    code: "HBP",
    shortLabel: "HBP",
    friendlyLabel: "Hit by Pitch",
    description: "Times the athlete was hit by a pitch and awarded first base.",
    sport: BB,
    category: "batting",
  },
  sac: {
    code: "SAC",
    shortLabel: "SAC",
    friendlyLabel: "Sacrifice Hits & Bunts",
    description: "Sacrifice hits and bunts that advanced a runner.",
    sport: BB,
    category: "batting",
  },
  sf: {
    code: "SF",
    shortLabel: "SF",
    friendlyLabel: "Sacrifice Flies",
    description: "Fly outs that scored a runner from third.",
    sport: BB,
    category: "batting",
  },
  roe: {
    code: "ROE",
    shortLabel: "ROE",
    friendlyLabel: "Reached on Error",
    description: "Times the athlete reached base because of a defensive error.",
    sport: BB,
    category: "batting",
  },
  fc: {
    code: "FC",
    shortLabel: "FC",
    friendlyLabel: "Fielder's Choice",
    description: "Hit into fielder's choice.",
    sport: BB,
    category: "batting",
  },
  sb: {
    code: "SB",
    shortLabel: "SB",
    friendlyLabel: "Stolen Bases",
    description: "Bases taken by advancing while the ball was live, without a hit.",
    sport: BB,
    category: "running",
  },
  sbPct: {
    code: "SB%",
    shortLabel: "SB%",
    friendlyLabel: "Stolen Base %",
    description: "Stolen base percentage.",
    sport: BB,
    category: "running",
  },
  cs: {
    code: "CS",
    shortLabel: "CS",
    friendlyLabel: "Caught Stealing",
    description: "Times thrown out while trying to steal. Lower is better.",
    sport: BB,
    category: "running",
  },
  pik: {
    code: "PIK",
    shortLabel: "PIK",
    friendlyLabel: "Picked Off",
    description: "Times caught off base by a pickoff throw. Lower is better.",
    sport: BB,
    category: "running",
  },

  // ── Pitching (GameChanger legend — 34) ──────────────────────────────────
  ip: {
    code: "IP",
    shortLabel: "IP",
    friendlyLabel: "Innings Pitched",
    description: "Innings completed as a pitcher (.1 = one out, .2 = two outs).",
    sport: BB,
    category: "pitching",
  },
  app: {
    code: "GP",
    shortLabel: "GP",
    friendlyLabel: "Games Pitched",
    description: "Games the athlete appeared as a pitcher.",
    sport: BB,
    category: "pitching",
  },
  gs: {
    code: "GS",
    shortLabel: "GS",
    friendlyLabel: "Games Started",
    description: "Games the athlete started as the pitcher.",
    sport: BB,
    category: "pitching",
  },
  bf: {
    code: "BF",
    shortLabel: "BF",
    friendlyLabel: "Total Batters Faced",
    description: "Total hitters this pitcher faced.",
    sport: BB,
    category: "pitching",
  },
  pitches: {
    code: "#P",
    shortLabel: "#P",
    friendlyLabel: "Total Pitches",
    description: "Pitches thrown during the season.",
    sport: BB,
    category: "pitching",
  },
  w: {
    code: "W",
    shortLabel: "W",
    friendlyLabel: "Wins",
    description: "Games credited as a win for this pitcher.",
    sport: BB,
    category: "pitching",
  },
  l: {
    code: "L",
    shortLabel: "L",
    friendlyLabel: "Losses",
    description: "Games credited as a loss for this pitcher.",
    sport: BB,
    category: "pitching",
  },
  sv: {
    code: "SV",
    shortLabel: "SV",
    friendlyLabel: "Saves",
    description: "Games finished under save rules while protecting a lead.",
    sport: BB,
    category: "pitching",
  },
  svo: {
    code: "SVO",
    shortLabel: "SVO",
    friendlyLabel: "Save Opportunities",
    description: "Games entered in a save situation.",
    sport: BB,
    category: "pitching",
  },
  bs: {
    code: "BS",
    shortLabel: "BS",
    friendlyLabel: "Blown Saves",
    description: "Save chances where the lead was lost. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  svPct: {
    code: "SV%",
    shortLabel: "SV%",
    friendlyLabel: "Save Percentage",
    description: "Saves divided by save opportunities.",
    sport: BB,
    category: "pitching",
  },
  hitsAllowed: {
    code: "H",
    shortLabel: "H",
    friendlyLabel: "Hits Allowed",
    description: "Hits given up while pitching. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  runsAllowed: {
    code: "R",
    shortLabel: "R",
    friendlyLabel: "Runs Allowed",
    description: "Total runs scored against this pitcher. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  er: {
    code: "ER",
    shortLabel: "ER",
    friendlyLabel: "Earned Runs Allowed",
    description: "Runs charged to the pitcher that were not due to errors. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  walksAllowed: {
    code: "BB",
    shortLabel: "BB",
    friendlyLabel: "Walks Allowed",
    description: "Base on balls (walks) allowed while pitching. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  k: {
    code: "SO",
    shortLabel: "SO",
    friendlyLabel: "Strikeouts",
    description: "Batters retired on strikes while pitching.",
    sport: BB,
    category: "pitching",
  },
  kLookingP: {
    code: "K-L",
    shortLabel: "K-L",
    friendlyLabel: "Strikeouts Looking",
    description: "Called third strikes thrown by this pitcher.",
    sport: BB,
    category: "pitching",
  },
  hitBatters: {
    code: "HBP",
    shortLabel: "HBP",
    friendlyLabel: "Hit Batters",
    description: "Batters hit by a pitch. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  era: {
    code: "ERA",
    shortLabel: "ERA",
    friendlyLabel: "Earned Run Average",
    description: "Earned runs allowed per nine innings. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  whip: {
    code: "WHIP",
    shortLabel: "WHIP",
    friendlyLabel: "WHIP",
    description: "Walks plus hits per innings pitched. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  lob: {
    code: "LOB",
    shortLabel: "LOB",
    friendlyLabel: "Runners Left on Base",
    description: "Runners left stranded while this pitcher was on the mound.",
    sport: BB,
    category: "pitching",
  },
  bk: {
    code: "BK",
    shortLabel: "BK",
    friendlyLabel: "Balks",
    description: "Illegal pitcher moves that advance runners. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  pikP: {
    code: "PIK",
    shortLabel: "PIK",
    friendlyLabel: "Runners Picked Off",
    description: "Runners picked off base by this pitcher.",
    sport: BB,
    category: "pitching",
  },
  csField: {
    code: "CS",
    shortLabel: "CS",
    friendlyLabel: "Runners Caught Stealing",
    description: "Runners thrown out attempting to steal (pitching/fielding).",
    sport: BB,
    category: "fielding",
  },
  sba: {
    code: "SB",
    shortLabel: "SB",
    friendlyLabel: "Stolen Bases Allowed",
    description: "Steals that succeeded against this pitcher or catcher. Lower is better.",
    sport: BB,
    category: "fielding",
  },
  sbaPct: {
    code: "SB%",
    shortLabel: "SB%",
    friendlyLabel: "Stolen Bases Allowed %",
    description: "Stolen bases allowed percentage. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  wp: {
    code: "WP",
    shortLabel: "WP",
    friendlyLabel: "Wild Pitches",
    description: "Pitches the catcher could not handle that advanced runners. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  baa: {
    code: "BAA",
    shortLabel: "BAA",
    friendlyLabel: "Opponent Batting Avg",
    description: "Opponent batting average. Lower is better.",
    sport: BB,
    category: "pitching",
  },
  mphFb: {
    code: "MPHFB",
    shortLabel: "MPHFB",
    friendlyLabel: "Fastball Avg Velocity",
    description: "Fastball average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },
  mphCt: {
    code: "MPHCT",
    shortLabel: "MPHCT",
    friendlyLabel: "Cutter Avg Velocity",
    description: "Cutter average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },
  mphCb: {
    code: "MPHCB",
    shortLabel: "MPHCB",
    friendlyLabel: "Curveball Avg Velocity",
    description: "Curveball average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },
  mphSl: {
    code: "MPHSL",
    shortLabel: "MPHSL",
    friendlyLabel: "Slider Avg Velocity",
    description: "Slider average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },
  mphCh: {
    code: "MPHCH",
    shortLabel: "MPHCH",
    friendlyLabel: "Changeup Avg Velocity",
    description: "Changeup average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },
  mphOs: {
    code: "MPHOS",
    shortLabel: "MPHOS",
    friendlyLabel: "Offspeed Avg Velocity",
    description: "Offspeed average velocity in miles per hour.",
    sport: BB,
    category: "pitching",
  },

  // ── Fielding (GameChanger legend — 7) ───────────────────────────────────
  tc: {
    code: "TC",
    shortLabel: "TC",
    friendlyLabel: "Total Chances",
    description: "Putouts + assists + errors — every chance to make a play.",
    sport: BB,
    category: "fielding",
  },
  a: {
    code: "A",
    shortLabel: "A",
    friendlyLabel: "Assists",
    description: "Throws that helped put a runner out.",
    sport: BB,
    category: "fielding",
  },
  po: {
    code: "PO",
    shortLabel: "PO",
    friendlyLabel: "Putouts",
    description: "Times the athlete recorded the out (catch, tag, or force).",
    sport: BB,
    category: "fielding",
  },
  fpct: {
    code: "FPCT",
    shortLabel: "FPCT",
    friendlyLabel: "Fielding Percentage",
    description: "Successful plays divided by total chances. Closer to 1.000 is better.",
    sport: BB,
    category: "fielding",
  },
  e: {
    code: "E",
    shortLabel: "E",
    friendlyLabel: "Errors",
    description: "Fielding mistakes charged against the athlete. Lower is better.",
    sport: BB,
    category: "fielding",
  },
  dp: {
    code: "DP",
    shortLabel: "DP",
    friendlyLabel: "Double Plays",
    description: "Times involved in turning two outs on one play.",
    sport: BB,
    category: "fielding",
  },
  tp: {
    code: "TP",
    shortLabel: "TP",
    friendlyLabel: "Triple Plays",
    description: "Times involved in turning three outs on one play.",
    sport: BB,
    category: "fielding",
  },

  // ── Extra baseball (kept for older imports) ─────────────────────────────
  tb: {
    code: "TB",
    shortLabel: "TB",
    friendlyLabel: "Total Bases",
    description: "Bases earned on hits (1 for a single, 2 for a double, and so on).",
    sport: BB,
    category: "batting",
  },
  xbh: {
    code: "XBH",
    shortLabel: "XBH",
    friendlyLabel: "Extra-Base Hits",
    description: "Doubles, triples, and home runs combined.",
    sport: BB,
    category: "batting",
  },
  gidp: {
    code: "GIDP",
    shortLabel: "GIDP",
    friendlyLabel: "Grounded Into Double Play",
    description: "Times a ground ball started a double play. Lower is better.",
    sport: BB,
    category: "situational",
  },
  qab: {
    code: "QAB",
    shortLabel: "QAB",
    friendlyLabel: "Quality At-Bats",
    description: "Plate appearances that met the team’s quality standard.",
    sport: BB,
    category: "situational",
  },
  qabPct: {
    code: "QAB%",
    shortLabel: "QAB%",
    friendlyLabel: "Quality At-Bat %",
    description: "Share of plate appearances that were quality at-bats.",
    sport: BB,
    category: "situational",
  },
  babip: {
    code: "BABIP",
    shortLabel: "BABIP",
    friendlyLabel: "Batting Average on Balls In Play",
    description: "Average on balls put in play (excludes strikeouts and home runs).",
    sport: BB,
    category: "advanced",
  },
  risp: {
    code: "RISP",
    shortLabel: "RISP",
    friendlyLabel: "Average with Runners in Scoring Position",
    description: "Batting average with runners in scoring position.",
    sport: BB,
    category: "situational",
  },
  twoOutRbi: {
    code: "2OUT RBI",
    shortLabel: "2OUT RBI",
    friendlyLabel: "Two-Out RBI",
    description: "Runs batted in with two outs.",
    sport: BB,
    category: "situational",
  },
  hld: {
    code: "HLD",
    shortLabel: "HLD",
    friendlyLabel: "Holds",
    description: "Relief appearances that protected a lead without finishing the game.",
    sport: BB,
    category: "pitching",
  },
  cg: {
    code: "CG",
    shortLabel: "CG",
    friendlyLabel: "Complete Games",
    description: "Games pitched from start to finish by this pitcher.",
    sport: BB,
    category: "pitching",
  },
  strikes: {
    code: "S",
    shortLabel: "S",
    friendlyLabel: "Strikes Thrown",
    description: "Pitches counted as strikes.",
    sport: BB,
    category: "pitching",
  },
  strikePct: {
    code: "STRIKE%",
    shortLabel: "STR%",
    friendlyLabel: "Strike %",
    description: "Percentage of pitches that were strikes.",
    sport: BB,
    category: "pitching",
  },
  k9: {
    code: "K/9",
    shortLabel: "K/9",
    friendlyLabel: "Strikeouts Per Nine",
    description: "Strikeouts scaled to a nine-inning game.",
    sport: BB,
    category: "advanced",
  },
  bb9: {
    code: "BB/9",
    shortLabel: "BB/9",
    friendlyLabel: "Walks Per Nine",
    description: "Walks allowed scaled to a nine-inning game. Lower is better.",
    sport: BB,
    category: "advanced",
  },
  fip: {
    code: "FIP",
    shortLabel: "FIP",
    friendlyLabel: "Fielding Independent Pitching",
    description: "ERA-like number based on strikeouts, walks, HBP, and home runs. Lower is better.",
    sport: BB,
    category: "advanced",
  },
  pb: {
    code: "PB",
    shortLabel: "PB",
    friendlyLabel: "Passed Balls",
    description: "Catcher misses that advanced runners. Lower is better.",
    sport: BB,
    category: "fielding",
  },
  innFielded: {
    code: "INN",
    shortLabel: "INN",
    friendlyLabel: "Innings Pitched",
    description: "Innings played on the mound or in the field (.1 = one out, .2 = two outs).",
    sport: BB,
    category: "positional",
  },
  hardHitPct: {
    code: "HARD%",
    shortLabel: "HARD%",
    friendlyLabel: "Hard-Hit %",
    description: "Share of balls in play that were hit hard.",
    sport: BB,
    category: "advanced",
  },
  barrelPct: {
    code: "BRRL%",
    shortLabel: "BRRL%",
    friendlyLabel: "Barrel %",
    description: "Share of balls in play with ideal exit speed and launch angle.",
    sport: BB,
    category: "advanced",
  },
  exitVelo: {
    code: "EV",
    shortLabel: "EV",
    friendlyLabel: "Exit Velocity",
    description: "Average speed of the ball off the bat (mph).",
    sport: BB,
    category: "advanced",
  },
  lineDrivePct: {
    code: "LD%",
    shortLabel: "LD%",
    friendlyLabel: "Line Drive %",
    description: "Share of balls in play that were line drives.",
    sport: BB,
    category: "advanced",
  },
  flyBallPct: {
    code: "FB%",
    shortLabel: "FB%",
    friendlyLabel: "Fly Ball %",
    description: "Share of balls in play that were fly balls.",
    sport: BB,
    category: "advanced",
  },
  groundBallPct: {
    code: "GB%",
    shortLabel: "GB%",
    friendlyLabel: "Ground Ball %",
    description: "Share of balls in play that were ground balls.",
    sport: BB,
    category: "advanced",
  },

  // GameChanger patience columns. The importer stores the camelCased header
  // (2S+3 → 2s3, PS/PA → psPa, <3 → 3). Look these up by that exact key.
  ps: {
    code: "PS",
    shortLabel: "PS",
    friendlyLabel: "Pitches Seen",
    description: "Total pitches the batter saw.",
    sport: BB,
    category: "batting",
  },
  psPa: {
    code: "PS/PA",
    shortLabel: "PS/PA",
    friendlyLabel: "Pitches per Plate Appearance",
    description: "Average pitches the batter saw in each plate appearance.",
    sport: BB,
    category: "batting",
  },
  "2s3": {
    code: "2S+3",
    shortLabel: "2S+3",
    friendlyLabel: "3+ Pitches After 2 Strikes",
    description: "Plate appearances where the batter saw at least three more pitches after the count reached two strikes.",
    sport: BB,
    category: "batting",
  },
  "2s3Pct": {
    code: "2S+3%",
    shortLabel: "2S+3%",
    friendlyLabel: "3+ Pitches After 2 Strikes %",
    description: "Share of plate appearances with at least three pitches after two strikes.",
    sport: BB,
    category: "batting",
  },
  "6": {
    code: "6+",
    shortLabel: "6+",
    friendlyLabel: "6+ Pitch Plate Appearances",
    description: "Plate appearances that lasted six or more pitches.",
    sport: BB,
    category: "batting",
  },
  "6Pct": {
    code: "6+%",
    shortLabel: "6+%",
    friendlyLabel: "6+ Pitch Plate Appearance %",
    description: "Share of plate appearances that lasted six or more pitches.",
    sport: BB,
    category: "batting",
  },
  "3": {
    code: "<3",
    shortLabel: "<3",
    friendlyLabel: "3-or-Fewer Pitch At-Bats",
    description: "At-bats decided in three pitches or fewer.",
    sport: BB,
    category: "batting",
  },
  "3Pct": {
    code: "<3%",
    shortLabel: "<3%",
    friendlyLabel: "3-or-Fewer Pitch At-Bat %",
    description: "Share of at-bats decided in three pitches or fewer.",
    sport: BB,
    category: "batting",
  },
  bbK: {
    code: "BB/K",
    shortLabel: "BB/K",
    friendlyLabel: "Walks per Strikeout",
    description: "Walks divided by strikeouts.",
    sport: BB,
    category: "batting",
  },
  paBb: {
    code: "PA/BB",
    shortLabel: "PA/BB",
    friendlyLabel: "Plate Appearances per Walk",
    description: "Plate appearances it takes, on average, to draw a walk. Lower means more walks.",
    sport: BB,
    category: "batting",
  },
  abHr: {
    code: "AB/HR",
    shortLabel: "AB/HR",
    friendlyLabel: "At-Bats per Home Run",
    description: "At-bats it takes, on average, to hit a home run. Lower means more power.",
    sport: BB,
    category: "batting",
  },
  paGp: {
    code: "PA/GP",
    shortLabel: "PA/GP",
    friendlyLabel: "Plate Appearances per Game",
    description: "Average plate appearances per game played.",
    sport: BB,
    category: "batting",
  },
  abGp: {
    code: "AB/GP",
    shortLabel: "AB/GP",
    friendlyLabel: "At-Bats per Game",
    description: "Average at-bats per game played.",
    sport: BB,
    category: "batting",
  },
  hhb: {
    code: "HHB",
    shortLabel: "HHB",
    friendlyLabel: "Hard-Hit Balls",
    description: "Line drives and hard ground balls.",
    sport: BB,
    category: "batting",
  },
  ci: {
    code: "CI",
    shortLabel: "CI",
    friendlyLabel: "Catcher's Interference",
    description: "Times the batter reached because the catcher interfered.",
    sport: BB,
    category: "batting",
  },
  gitp: {
    code: "GITP",
    shortLabel: "GITP",
    friendlyLabel: "Hit into Triple Play",
    description: "Times the batter hit into a triple play. Lower is better.",
    sport: BB,
    category: "situational",
  },
};

/**
 * Raw GameChanger / display codes → storage key, by category.
 * Mirrors src/lib/gamechanger.js FIELD_ALIASES for display-only resolution.
 */
export const CODE_BY_CATEGORY = {
  batting: {
    gp: "gp",
    pa: "pa",
    ab: "ab",
    avg: "avg",
    obp: "obp",
    ops: "ops",
    slg: "slg",
    h: "h",
    "1b": "1b",
    "2b": "2b",
    "3b": "3b",
    hr: "hr",
    rbi: "rbi",
    r: "r",
    bb: "bb",
    so: "so",
    k: "so",
    "k-l": "kLooking",
    kl: "kLooking",
    hbp: "hbp",
    sac: "sac",
    sh: "sac",
    sf: "sf",
    roe: "roe",
    fc: "fc",
    sb: "sb",
    "sb%": "sbPct",
    cs: "cs",
    pik: "pik",
    ps: "ps",
    pspa: "psPa",
    "2s3": "2s3",
    "2s+3": "2s3",
    "2s3%": "2s3Pct",
    "2s+3%": "2s3Pct",
    "6": "6",
    "6+": "6",
    "6%": "6Pct",
    "6+%": "6Pct",
    "3": "3",
    "<3": "3",
    "3%": "3Pct",
    "<3%": "3Pct",
    bbk: "bbK",
    "bb/k": "bbK",
    pabb: "paBb",
    "pa/bb": "paBb",
    abhr: "abHr",
    "ab/hr": "abHr",
    pagp: "paGp",
    "pa/gp": "paGp",
    abgp: "abGp",
    "ab/gp": "abGp",
    hhb: "hhb",
    ci: "ci",
    gitp: "gitp",
    barsp: "risp",
    "ba/rsp": "risp",
    flb: "flyBallPct",
    "flb%": "flyBallPct",
    "2outrbi": "twoOutRbi",
  },
  pitching: {
    ip: "ip",
    gp: "app",
    g: "app",
    app: "app",
    gs: "gs",
    bf: "bf",
    "#p": "pitches",
    pitches: "pitches",
    p: "pitches",
    w: "w",
    l: "l",
    sv: "sv",
    svo: "svo",
    bs: "bs",
    "sv%": "svPct",
    h: "hitsAllowed",
    r: "runsAllowed",
    er: "er",
    bb: "walksAllowed",
    so: "k",
    k: "k",
    "k-l": "kLookingP",
    kl: "kLookingP",
    hbp: "hitBatters",
    era: "era",
    whip: "whip",
    lob: "lob",
    bk: "bk",
    pik: "pikP",
    cs: "csField",
    sb: "sba",
    "sb%": "sbaPct",
    wp: "wp",
    baa: "baa",
    mphfb: "mphFb",
    mphct: "mphCt",
    mphcb: "mphCb",
    mphsl: "mphSl",
    mphch: "mphCh",
    mphos: "mphOs",
  },
  fielding: {
    tc: "tc",
    a: "a",
    po: "po",
    fpct: "fpct",
    "f%": "fpct",
    "fld%": "fpct",
    e: "e",
    dp: "dp",
    tp: "tp",
    sb: "sba",
    sba: "sba",
    cs: "csField",
    inn: "innFielded",
    innfielded: "innFielded",
  },
  positional: {
    inn: "innFielded",
    innfielded: "innFielded",
  },
  running: {
    sb: "sb",
    cs: "cs",
    "sb%": "sbPct",
    pik: "pik",
  },
};

/**
 * Exact aliases only (full key → storage key). Never use these for substring
 * .replace() on labels — that is what turned OBP into "obbinn" when `p` was
 * replaced inside the key.
 */
const KEY_ALIASES = {
  hp: "hitsAllowed",
  ha: "hitsAllowed",
  hitsallowed: "hitsAllowed",
  rp: "runsAllowed",
  ra: "runsAllowed",
  runsallowed: "runsAllowed",
  bbp: "walksAllowed",
  bba: "walksAllowed",
  walksallowed: "walksAllowed",
  sh: "sac",
  inn: "innFielded",
  innings: "ip",
  inningspitched: "ip",
  // Recover keys mangled by historical substring replaces (obp + p→binn, etc.)
  obbinn: "obp",
  obpinn: "obp",
  obbin: "obp",
  "123inn": "innFielded",
  "12inn": "innFielded",
  "1inn": "innFielded",
  "2s+3": "2s3",
  "2s+3%": "2s3Pct",
  "6+": "6",
  "6+%": "6Pct",
  "<3": "3",
  "<3%": "3Pct",
  "2outrbi": "twoOutRbi",
  "2OutRbi": "twoOutRbi",
  barsp: "risp",
  baRsp: "risp",
  barisp: "risp",
  baRisp: "risp",
  flbpct: "flyBallPct",
  flbPct: "flyBallPct",
};

/** Uppercase GameChanger codes that are unique (no batting/pitching clash). */
const UNIQUE_CODE_TO_KEY = {
  AVG: "avg",
  OBP: "obp",
  OPS: "ops",
  SLG: "slg",
  PA: "pa",
  AB: "ab",
  "1B": "1b",
  "2B": "2b",
  "3B": "3b",
  HR: "hr",
  RBI: "rbi",
  SO: "so",
  "K-L": "kLooking",
  HBP: "hbp",
  SAC: "sac",
  SF: "sf",
  ROE: "roe",
  FC: "fc",
  IP: "ip",
  INN: "innFielded",
  ERA: "era",
  WHIP: "whip",
  BF: "bf",
  "#P": "pitches",
  SVO: "svo",
  "SV%": "svPct",
  BAA: "baa",
  FPCT: "fpct",
  TC: "tc",
  PO: "po",
  DP: "dp",
  TP: "tp",
  PPG: "ppg",
  RPG: "rpg",
  APG: "apg",
  "FG%": "fg_pct",
  "3P%": "three_pct",
  "FT%": "ft_pct",
};

/**
 * Exact lookup tables — built once. Lookups are always full-string match on the
 * trimmed key / uppercase code. No partial regex replaces on codes.
 */
const STAT_MAP_BY_STORAGE = (() => {
  const map = Object.create(null);
  Object.entries(STAT_DICTIONARY).forEach(([storageKey, def]) => {
    map[storageKey] = { key: storageKey, ...def };
    map[storageKey.toUpperCase()] = map[storageKey];
    map[storageKey.toLowerCase()] = map[storageKey];
  });
  Object.entries(KEY_ALIASES).forEach(([alias, storageKey]) => {
    if (!STAT_DICTIONARY[storageKey]) return;
    const def = { key: storageKey, ...STAT_DICTIONARY[storageKey] };
    map[alias] = def;
    map[alias.toUpperCase()] = def;
    map[alias.toLowerCase()] = def;
  });
  Object.entries(UNIQUE_CODE_TO_KEY).forEach(([code, storageKey]) => {
    if (!STAT_DICTIONARY[storageKey]) return;
    const def = { key: storageKey, ...STAT_DICTIONARY[storageKey] };
    map[code] = def;
    map[code.toUpperCase()] = def;
  });
  return map;
})();

const STAT_MAP_BY_CATEGORY_CODE = (() => {
  const map = Object.create(null);
  Object.entries(CODE_BY_CATEGORY).forEach(([category, codes]) => {
    Object.entries(codes).forEach(([code, storageKey]) => {
      if (!STAT_DICTIONARY[storageKey]) return;
      const def = { key: storageKey, ...STAT_DICTIONARY[storageKey] };
      const normalized = String(code).trim().toUpperCase();
      map[`${category}:${normalized}`] = def;
    });
  });
  return map;
})();

/**
 * Fallback for a key the dictionary does not know.
 * Split camelCase and snake_case only. Never pull a digit away from a letter —
 * that is what turned the stored key 2s3 into the header "2 S 3".
 */
const humanizeKey = (key) => {
  const raw = String(key || "").trim();
  if (!raw) return "Statistic";
  const words = raw
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 1 && words[0].length <= 8) return words[0].toUpperCase();
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const fallbackDef = (raw) => ({
  key: raw,
  code: raw ? String(raw).trim().toUpperCase() : "",
  shortLabel: raw ? String(raw).trim().toUpperCase() : "",
  friendlyLabel: humanizeKey(raw),
  description: "A season or career statistic recorded for this athlete.",
  sport: BOTH,
  category: "other",
});

/**
 * Resolve any storage key or GameChanger code to a dictionary entry.
 * Exact full-key lookup only — never substring .replace() on codes.
 * @param {string} key
 * @param {{ category?: string }} [options]
 */
export function getStatDef(key, options = {}) {
  const raw = String(key || "").trim();
  const category = String(options.category || "")
    .trim()
    .toLowerCase();

  if (!raw) return fallbackDef("");

  // 1) Exact storage key / alias / unique code (case-insensitive via map).
  const direct = STAT_MAP_BY_STORAGE[raw] || STAT_MAP_BY_STORAGE[raw.toUpperCase()] || STAT_MAP_BY_STORAGE[raw.toLowerCase()];
  if (direct) return direct;

  // 2) Category-qualified GameChanger code (H|pitching vs H|batting).
  const code = raw.toUpperCase().replace(/\s+/g, "");
  if (category) {
    const scoped = STAT_MAP_BY_CATEGORY_CODE[`${category}:${code}`];
    if (scoped) return scoped;
  }

  // 3) Unique bare code (OBP, RBI, IP, INN, 1B, …).
  const unique = STAT_MAP_BY_STORAGE[code];
  if (unique) return unique;

  // 4) Category maps for ambiguous short codes — exact code match only.
  if (category && CODE_BY_CATEGORY[category]) {
    const storageKey = CODE_BY_CATEGORY[category][raw.toLowerCase()];
    if (storageKey && STAT_DICTIONARY[storageKey]) {
      return { key: storageKey, ...STAT_DICTIONARY[storageKey] };
    }
  }

  // 5) Prefer batting → pitching → fielding for ambiguous exact codes only.
  for (const section of ["batting", "pitching", "fielding", "running"]) {
    const storageKey = CODE_BY_CATEGORY[section]?.[raw.toLowerCase()];
    if (storageKey && STAT_DICTIONARY[storageKey]) {
      return { key: storageKey, ...STAT_DICTIONARY[storageKey] };
    }
  }

  return fallbackDef(raw);
}

/**
 * @param {string} key
 * @param {"short"|"friendly"|"code"} [mode="friendly"]
 * @param {{ category?: string }} [options]
 */
export function formatStatLabel(key, mode = "friendly", options = {}) {
  // Guard: callers sometimes pass options as the 2nd arg.
  const opts = mode && typeof mode === "object" ? mode : options;
  const resolvedMode = mode && typeof mode === "object" ? "friendly" : mode || "friendly";
  const def = getStatDef(key, opts);
  if (resolvedMode === "short") return def.shortLabel || def.code || key;
  if (resolvedMode === "code") return def.code || def.shortLabel || key;
  return def.friendlyLabel || def.shortLabel || key;
}

/** Parent-friendly header for vault / yearbook / cards. */
export function getFriendlyStatLabel(key, categoryOrOptions = {}) {
  const options =
    typeof categoryOrOptions === "string"
      ? { category: categoryOrOptions }
      : categoryOrOptions || {};
  return formatStatLabel(key, "friendly", options);
}

export function getStatDescription(key, options = {}) {
  return getStatDef(key, options).description;
}

/** Compact picker line: "FPCT — Fielding Percentage" */
export function formatStatPickerLabel(key, options = {}) {
  const def = getStatDef(key, options);
  const code = def.code || def.shortLabel;
  const friendly = def.friendlyLabel || code;
  if (!code) return friendly;
  if (code === friendly) return code;
  return `${code} — ${friendly}`;
}
