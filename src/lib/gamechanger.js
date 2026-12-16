// GameChanger (and any sectioned stat export) reader.
//
// A real GameChanger export looks like this:
//
//   Row 1:  Batting , , , , Pitching , , Fielding
//   Row 2:  Number, Last, First, GP, PA, AB, AVG, OBP, OPS, ERA, WHIP, FPCT
//   Row 3+: "0","Hill","Phineas","14","34","24",".083",...
//
// There is no "Player Name" column. The schema is row 2, row 1 only labels the
// stat groups, and a player is `First + Last`. Every column after Number, Last
// and First is a statistic: known ones get a normalized club key, everything
// else keeps its own normalized key, the source column name and the raw value.
import { parseRecords } from "./csv";
import {
  CATEGORY_LABEL,
  METRIC_BY_KEY,
  labelFor,
  metricFor,
  shortFor,
  STAT_CATEGORIES,
} from "./stats";

const token = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, "")
    .trim();

const SECTION_ALIASES = [
  { key: "batting", aliases: ["batting", "hitting", "offense", "offensive", "batting stats", "hitting stats"] },
  { key: "pitching", aliases: ["pitching", "pitching stats", "pitching totals", "pitching stats totals"] },
  { key: "fielding", aliases: ["fielding", "defense", "fielding stats", "fielding totals"] },
  { key: "running", aliases: ["baserunning", "base running", "running", "running stats"] },
  { key: "situational", aliases: ["situational", "situational stats", "clutch"] },
  { key: "advanced", aliases: ["advanced", "advanced stats", "advanced metrics"] },
  { key: "positional", aliases: ["positional", "by position", "position"] },
];

const CATEGORY_ORDER = Object.fromEntries(
  STAT_CATEGORIES.map((category, index) => [category.key, index])
);

const sectionFromMarker = (text) => {
  const clean = token(String(text).replace(/[:\-–—]+$/g, ""));
  return SECTION_ALIASES.find((entry) => entry.aliases.some((alias) => token(alias) === clean))?.key || null;
};

const NAME_TOKENS = ["player", "name", "playername", "athlete", "fullname", "playerfullname"];
const FIRST_TOKENS = ["first", "firstname", "fname", "givenname"];
const LAST_TOKENS = ["last", "lastname", "lname", "surname", "familyname"];
const JERSEY_TOKENS = ["#", "no", "num", "number", "jersey", "jerseynumber", "uniformnumber", "playerid"];
const GAME_TOKENS = ["gp", "g", "games", "gamesplayed", "appearances"];

const isNameHeader = (header) => NAME_TOKENS.includes(token(header));
const isFirstHeader = (header) => FIRST_TOKENS.includes(token(header));
const isLastHeader = (header) => LAST_TOKENS.includes(token(header));
const isJerseyHeader = (header) => {
  const clean = String(header || "").toLowerCase().replace(/[^a-z0-9#]/g, "");
  return JERSEY_TOKENS.includes(clean);
};
const isGameHeader = (header) => GAME_TOKENS.includes(token(header));

const BATTING_MARKERS = ["avg", "obp", "slg", "ops", "ab", "hr", "rbi", "2b", "3b"];

const sectionFromHeaders = (headers = []) => {
  const tokens = headers.map((header) => token(header));
  if (tokens.some((marker) => BATTING_MARKERS.includes(marker))) return "batting";
  if (tokens.some((marker) => ["ip", "era", "whip", "k/9", "bb/9", "fip", "baa"].includes(marker))) return "pitching";
  if (tokens.some((marker) => ["fpct", "tc", "dp", "pb", "sba"].includes(marker))) return "fielding";
  return null;
};

const FIELD_ALIASES = {
  batting: {
    ab: "ab",
    pa: "pa",
    r: "r",
    h: "h",
    "2b": "2b",
    "3b": "3b",
    hr: "hr",
    rbi: "rbi",
    bb: "bb",
    k: "so",
    so: "so",
    sb: "sb",
    cs: "cs",
    hbp: "hbp",
    sf: "sf",
    sh: "sac",
    sac: "sac",
    gidp: "gidp",
    tb: "tb",
    xbh: "xbh",
    avg: "avg",
    obp: "obp",
    slg: "slg",
    ops: "ops",
    qab: "qab",
    "qab%": "qabPct",
    babip: "babip",
    roe: "roe",
    fc: "fc",
    risp: "risp",
    "2outrbi": "twoOutRbi",
    "hardhit%": "hardHitPct",
    "ld%": "lineDrivePct",
    "fb%": "flyBallPct",
    "gb%": "groundBallPct",
    "1b": "1b",
    kl: "kLooking",
    "sb%": "sbPct",
    pik: "pik",
    ps: "ps",
    pspa: "psPa",
    "2s3": "2s3",
    "2s3%": "2s3Pct",
    "6": "6",
    "6%": "6Pct",
    "3": "3",
    "3%": "3Pct",
    bbk: "bbK",
    pabb: "paBb",
    abhr: "abHr",
    pagp: "paGp",
    abgp: "abGp",
    hhb: "hhb",
    ci: "ci",
    gitp: "gitp",
    barsp: "risp",
    "flb%": "flyBallPct",
    "2outrbi": "twoOutRbi",
  },
  pitching: {
    app: "app",
    gp: "app",
    g: "app",
    gs: "gs",
    w: "w",
    l: "l",
    sv: "sv",
    bs: "bs",
    hld: "hld",
    cg: "cg",
    ip: "ip",
    h: "hitsAllowed",
    r: "runsAllowed",
    er: "er",
    bb: "walksAllowed",
    k: "k",
    so: "k",
    era: "era",
    whip: "whip",
    "k/9": "k9",
    "bb/9": "bb9",
    baa: "baa",
    fip: "fip",
    pitches: "pitches",
    strikes: "strikes",
    "strike%": "strikePct",
    "s%": "strikePct",
    p: "pitches",
    bf: "bf",
    svo: "svo",
    "sv%": "svPct",
    hbp: "hitBatters",
    lob: "lob",
    bk: "bk",
    pik: "pikP",
    cs: "csField",
    sb: "sba",
    "sb%": "sbaPct",
    wp: "wp",
    kl: "kLookingP",
    mphfb: "mphFb",
    mphct: "mphCt",
    mphcb: "mphCb",
    mphsl: "mphSl",
    mphch: "mphCh",
    mphos: "mphOs",
  },
  fielding: {
    tc: "tc",
    po: "po",
    a: "a",
    e: "e",
    fpct: "fpct",
    dp: "dp",
    tp: "tp",
    pb: "pb",
    sba: "sba",
    sb: "sba",
    cs: "csField",
    inn: "innFielded",
    innfielded: "innFielded",
  },
  running: { sb: "sb", cs: "cs", "sb%": "sbPct" },
  situational: {},
  advanced: {},
  positional: {},
};

const camelKey = (header) => {
  const words = String(header || "")
    .replace(/%/g, " Pct ")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  if (!words.length) return "field";
  return words
    .map((word, index) =>
      index === 0
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join("");
};

const prettyLabel = (header) => String(header || "").trim().replace(/\s+/g, " ");

const fieldFromKey = (key, header, section) => {
  const metric = METRIC_BY_KEY[key];
  if (metric) {
    return {
      key: metric.key,
      label: labelFor(metric.key),
      short: shortFor(metric.key),
      category: metric.category || section || "other",
    };
  }
  return {
    key,
    label: prettyLabel(header) || key,
    short: prettyLabel(header) || key,
    category: section || "other",
  };
};

// A single export can prefix columns with the group instead of using sections.
const resolveColumn = (header, fallbackSection) => {
  const parts = String(header || "").trim().split(/\s+/);
  if (parts.length > 1) {
    const prefixed = sectionFromMarker(parts[0]);
    if (prefixed) return { section: prefixed, header: parts.slice(1).join(" ") };
  }
  return { section: fallbackSection || "batting", header };
};

const fieldFor = (header, section) => {
  // GP means games played in a hitting sheet, games pitched in a pitching one.
  if (isGameHeader(header) && (!section || section === "batting")) return { role: "games" };
  if (isJerseyHeader(header)) return { role: "jersey" };
  if (isNameHeader(header) || isFirstHeader(header) || isLastHeader(header)) return { role: "name" };
  const aliases = FIELD_ALIASES[section] || {};
  const mapped = aliases[token(header)];
  if (mapped) return fieldFromKey(mapped, header, section);
  const metric = metricFor(header);
  if (metric) return fieldFromKey(metric.key, header, section);
  return fieldFromKey(camelKey(header), header, section);
};

// Row 2 of a GameChanger export: the real schema, identified by First + Last
// or by a single player-name column. Row 1 (Batting/Pitching/Fielding) never is.
const isHeaderRow = (cells = []) => {
  const nonEmpty = cells.map((cell) => String(cell).trim()).filter(Boolean);
  if (nonEmpty.length < 2) return false;
  const hasFirstLast =
    nonEmpty.some((cell) => isFirstHeader(cell)) && nonEmpty.some((cell) => isLastHeader(cell));
  if (!hasFirstLast && !nonEmpty.some((cell) => isNameHeader(cell))) return false;
  const textCells = nonEmpty.filter((cell) => !/^[-\d.,%/: ]+$/.test(cell));
  return textCells.length >= 2;
};

// Row 1: only stat group labels, everything else blank.
const isCategoryRow = (cells = []) => {
  const nonEmpty = cells.map((cell) => String(cell).trim()).filter(Boolean);
  if (nonEmpty.length < 1) return false;
  return nonEmpty.every((cell) => sectionFromMarker(cell));
};

// Column ranges from the category row: each label owns the columns up to the
// next label. Only trusted when it lines up with the header row.
const buildCategoryColumns = (categoryRow, width) => {
  if (!categoryRow || categoryRow.length !== width) return null;
  const columns = new Array(width).fill(null);
  let current = null;
  for (let index = 0; index < width; index += 1) {
    const marker = sectionFromMarker(categoryRow[index] || "");
    if (marker) current = marker;
    columns[index] = current;
  }
  return columns.some(Boolean) ? columns : null;
};

const SKIP_ROW = /^(totals?|team|team totals|grand total|glossary|legend)$/i;

const normalizeName = (name) =>
  String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9,\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^([^,]+),\s*(.+)$/, "$2 $1");

function readMeta(records = []) {
  const head = records.slice(0, 10);
  let teamName = "";
  let season = "";
  let record = "";

  // "Team Name","NexTec Eagles" — a label cell followed by its value.
  head.forEach((cells) => {
    const values = cells.map((cell) => String(cell).trim());
    values.forEach((cell, index) => {
      const key = token(cell);
      const next = values.slice(index + 1).find(Boolean) || "";
      if (!teamName && ["team", "teamname", "organization"].includes(key)) teamName = next;
      if (!season && ["season", "seasontype"].includes(key)) season = next;
      if (!record && ["record", "wl", "w-l"].includes(key)) record = next;
    });
  });

  const joined = head.flat().map((cell) => String(cell).trim()).filter(Boolean).join(" | ");
  const grab = (pattern) => {
    const match = joined.match(pattern);
    return match ? match[1].trim() : "";
  };

  if (!teamName) teamName = grab(/team(?:\s*name)?\s*[:\-,]\s*([^|]+)/i);
  if (!season) season = grab(/season\s*[:\-,]\s*([^|]+)/i);
  if (!record) record = grab(/record\s*[:\-,]\s*([^|]+)/i);

  if (!teamName || !season) {
    const titleRow = head.find((cells) => {
      const nonEmpty = cells.map((cell) => String(cell).trim()).filter(Boolean);
      return (
        nonEmpty.length === 1 &&
        nonEmpty[0].length > 3 &&
        !sectionFromMarker(nonEmpty[0])
      );
    });
    if (titleRow) {
      const line = titleRow.map((cell) => String(cell).trim()).filter(Boolean)[0];
      const year = line.match(/\b(19|20)\d{2}\b/);
      if (!season && year) season = line.slice(year.index).trim();
      if (!teamName) {
        teamName = line
          .replace(/\b(19|20)\d{2}\b/, "")
          .replace(/[-–—|:]+/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      }
    }
  }

  return { teamName, season, record };
}

export function parseGameChanger(text) {
  const { records } = parseRecords(text);
  const rows = records.filter((cells) => cells.some((cell) => String(cell).trim() !== ""));
  const meta = readMeta(rows);

  const players = new Map();
  const columns = new Map();

  let headers = null;
  let firstIndex = -1;
  let lastIndex = -1;
  let nameIndex = -1;
  let explicitSection = null;
  let categoryColumns = null;
  let pendingCategoryRow = null;

  rows.forEach((cells) => {
    const filled = cells.map((cell) => String(cell).trim());
    const nonEmpty = filled.filter(Boolean);
    if (!nonEmpty.length) return;

    // A lone "Pitching" row starts a new stat group.
    if (nonEmpty.length === 1) {
      const marker = sectionFromMarker(nonEmpty[0]);
      if (marker) {
        explicitSection = marker;
        headers = null;
        categoryColumns = null;
        return;
      }
    }

    // Row 1: stat group labels. Held for the schema row that follows.
    if (isCategoryRow(filled)) {
      pendingCategoryRow = filled;
      return;
    }

    // Row 2: the actual column names.
    if (isHeaderRow(filled)) {
      headers = filled;
      firstIndex = headers.findIndex((header) => isFirstHeader(header));
      lastIndex = headers.findIndex((header) => isLastHeader(header));
      nameIndex = headers.findIndex((header) => isNameHeader(header));
      categoryColumns = buildCategoryColumns(pendingCategoryRow, filled.length);
      if (!categoryColumns) explicitSection = sectionFromHeaders(filled) || explicitSection;
      pendingCategoryRow = null;
      return;
    }

    if (!headers) return;

    // A player row needs a first and last name (or a single name column).
    const first = firstIndex >= 0 ? filled[firstIndex] : "";
    const last = lastIndex >= 0 ? filled[lastIndex] : "";
    const single = nameIndex >= 0 ? filled[nameIndex] : "";
    let name = "";
    if (firstIndex >= 0 && lastIndex >= 0) {
      if (!first || !last) return;
      if (SKIP_ROW.test(first) || SKIP_ROW.test(last)) return;
      name = `${first} ${last}`.replace(/\s+/g, " ").trim();
    } else if (single) {
      if (SKIP_ROW.test(single)) return;
      name = single;
    } else {
      return;
    }
    if (SKIP_ROW.test(name)) return;

    const key = normalizeName(name);
    if (!key) return;
    let player = players.get(key);
    if (!player) {
      player = { name, jersey: "", games: 0, fields: [], raw: {}, categories: [] };
      players.set(key, player);
    }

    headers.forEach((header, index) => {
      if (!header) return;
      if (index === firstIndex || index === lastIndex || index === nameIndex) return;
      const value = filled[index];
      if (!value || value === "-" || value === "—") return;

      const hint =
        (categoryColumns && categoryColumns[index]) ||
        explicitSection ||
        metricFor(header)?.category ||
        "other";
      const resolved = resolveColumn(header, hint);
      const field = fieldFor(resolved.header, resolved.section);
      if (field.role === "name") return;
      if (field.role === "jersey") {
        if (!player.jersey) player.jersey = value.replace(/^#/, "").trim();
        return;
      }
      if (field.role === "games") {
        const games = Number(value.replace(/[^0-9.]/g, ""));
        if (!Number.isNaN(games) && games > 0) player.games = Math.max(player.games || 0, games);
        return;
      }

      player.raw[`${resolved.section}.${resolved.header}`] = value;
      if (player.fields.some((entry) => entry.key === field.key)) return;
      player.fields.push({
        key: field.key,
        label: field.label,
        short: field.short,
        category: field.category,
        source: resolved.header,
        value,
      });
      if (!player.categories.includes(field.category)) player.categories.push(field.category);

      if (!columns.has(header)) {
        columns.set(header, {
          source: header,
          key: field.key,
          label: field.label,
          category: field.category,
          sample: value,
        });
      }
    });
  });

  const list = Array.from(players.values());

  // Stat groups the file actually carried, in stat-sheet order.
  const groups = new Map();
  list.forEach((player) => {
    const counted = new Set();
    player.fields.forEach((field) => {
      const record = groups.get(field.category) || {
        key: field.category,
        headers: new Set(),
        rows: 0,
      };
      record.headers.add(field.source);
      if (!counted.has(field.category)) {
        record.rows += 1;
        counted.add(field.category);
      }
      groups.set(field.category, record);
    });
  });

  const sections = Array.from(groups.values())
    .sort((a, b) => (CATEGORY_ORDER[a.key] ?? 99) - (CATEGORY_ORDER[b.key] ?? 99))
    .map((record) => ({
      key: record.key,
      label: CATEGORY_LABEL[record.key] || record.key,
      headers: Array.from(record.headers),
      rows: record.rows,
    }));

  return {
    meta,
    players: list,
    columns: Array.from(columns.values()),
    sections,
    playerCount: list.length,
    fieldCount: list.reduce((total, player) => total + player.fields.length, 0),
    seasonDetected: Boolean(meta.season),
  };
}

// A short line for the vault: the columns this export carried, grouped.
export function describeSections(result) {
  return (result?.sections || []).map((entry) => ({
    key: entry.key,
    label: entry.label,
    columns: entry.headers.length,
    rows: entry.rows,
  }));
}