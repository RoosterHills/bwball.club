// GameChanger (and any sectioned stat export) reader. Exports repeat a header
// row per stat group — batting, pitching, fielding — so the file is read
// section by section. Every column that carries a value is kept: known columns
// get a normalized club key, everything else keeps its own normalized key, the
// source column name and the raw value.
import { parseRecords } from "./csv";
import { CATEGORY_LABEL, METRIC_BY_KEY, metricFor } from "./stats";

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

const sectionFromMarker = (text) => {
  const clean = token(String(text).replace(/[:\-–—]+$/g, ""));
  return SECTION_ALIASES.find((entry) => entry.aliases.some((alias) => token(alias) === clean))?.key || null;
};

const NAME_TOKENS = ["player", "name", "playername", "athlete", "fullname", "playerfullname"];
const JERSEY_TOKENS = ["#", "no", "num", "number", "jersey", "jerseynumber", "uniformnumber"];
const GAME_TOKENS = ["gp", "g", "games", "gamesplayed", "appearances"];

const isNameHeader = (header) => NAME_TOKENS.includes(token(header));
const isJerseyHeader = (header) => {
  const clean = String(header || "").toLowerCase().replace(/[^a-z0-9#]/g, "");
  return JERSEY_TOKENS.includes(clean);
};
const isGameHeader = (header) => GAME_TOKENS.includes(token(header));

const sectionFromHeaders = (headers = []) => {
  const tokens = headers.map((header) => token(header));
  if (tokens.some((t) => ["ip", "era", "whip", "k/9", "bb/9", "fip", "baa"].includes(t))) return "pitching";
  if (tokens.some((t) => ["fpct", "tc", "dp", "pb", "sba"].includes(t))) return "fielding";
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
  },
  pitching: {
    app: "app",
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
    "innfielded": "innFielded",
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
      label: metric.label,
      short: metric.short,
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
  if (isGameHeader(header)) return { role: "games" };
  if (isJerseyHeader(header)) return { role: "jersey" };
  if (isNameHeader(header)) return { role: "name" };
  const aliases = FIELD_ALIASES[section] || {};
  const mapped = aliases[token(header)];
  if (mapped) return fieldFromKey(mapped, header, section);
  const metric = metricFor(header);
  if (metric) return fieldFromKey(metric.key, header, section);
  return fieldFromKey(camelKey(header), header, section);
};

const isHeaderRow = (cells = []) => {
  const nonEmpty = cells.map((cell) => String(cell).trim()).filter(Boolean);
  if (nonEmpty.length < 2) return false;
  if (!nonEmpty.some((cell) => isNameHeader(cell))) return false;
  const textCells = nonEmpty.filter((cell) => !/^[-\d.,%/: ]+$/.test(cell));
  return textCells.length >= 2;
};

const TOTALS = /^(total|totals|team|team totals|grand total)$/i;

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
      return nonEmpty.length === 1 && nonEmpty[0].length > 3 && !sectionFromMarker(nonEmpty[0]);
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
  const sections = new Map();
  let headers = null;
  let section = null;

  rows.forEach((cells) => {
    const filled = cells.map((cell) => String(cell).trim());
    const nonEmpty = filled.filter(Boolean);
    if (!nonEmpty.length) return;

    if (nonEmpty.length === 1) {
      const marker = sectionFromMarker(nonEmpty[0]);
      if (marker) {
        section = marker;
        headers = null;
        return;
      }
    }

    if (isHeaderRow(filled)) {
      headers = filled;
      section = sectionFromHeaders(filled) || "batting";
      const record = sections.get(section) || { key: section, headers: new Set(), rows: 0 };
      filled.filter(Boolean).forEach((header) => record.headers.add(header));
      sections.set(section, record);
      return;
    }

    if (!headers) return;
    const nameIndex = headers.findIndex((header) => isNameHeader(header));
    if (nameIndex === -1) return;
    const name = filled[nameIndex];
    if (!name || TOTALS.test(name)) return;

    const key = normalizeName(name);
    if (!key) return;
    let player = players.get(key);
    if (!player) {
      player = { name, jersey: "", games: 0, fields: [], raw: {}, categories: [] };
      players.set(key, player);
    }

    headers.forEach((header, index) => {
      const value = filled[index];
      if (!header || !value || value === "-" || value === "—") return;
      const resolved = resolveColumn(header, section);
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

    const record = sections.get(section);
    if (record) record.rows += 1;
  });

  const list = Array.from(players.values());

  return {
    meta,
    players: list,
    columns: Array.from(columns.values()),
    sections: Array.from(sections.values()).map((record) => ({
      key: record.key,
      label: CATEGORY_LABEL[record.key] || record.key,
      headers: Array.from(record.headers),
      rows: record.rows,
    })),
    playerCount: list.length,
    fieldCount: list.reduce((total, player) => total + player.fields.length, 0),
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