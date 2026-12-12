import { base44 } from "@/api/base44Client";

export const INVITE_ROLES = [
  { key: "player", label: "Player" },
  { key: "parent", label: "Parent / Guardian" },
  { key: "coach", label: "Coach" },
  { key: "staff", label: "Staff" },
  { key: "alumni", label: "Alumni" },
];

export const SPORT_OPTIONS = [
  { key: "baseball", label: "Baseball" },
  { key: "basketball", label: "Basketball" },
];

export const BASEBALL_POSITIONS = [
  "Pitcher",
  "Catcher",
  "First Base",
  "Second Base",
  "Third Base",
  "Shortstop",
  "Left Field",
  "Center Field",
  "Right Field",
  "Utility",
];

export const BASKETBALL_POSITIONS = [
  "Point Guard",
  "Shooting Guard",
  "Small Forward",
  "Power Forward",
  "Center",
  "Utility",
];

export const GRADE_LEVELS = [
  "3rd Grade",
  "4th Grade",
  "5th Grade",
  "6th Grade",
  "7th Grade",
  "8th Grade",
  "9th Grade (Freshman)",
  "10th Grade (Sophomore)",
  "11th Grade (Junior)",
  "12th Grade (Senior)",
  "College / Alumni",
];

export const ROLE_LABEL_MAP = Object.fromEntries(INVITE_ROLES.map((r) => [r.key, r.label]));

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export function submissionFullName(sub) {
  return [sub?.first_name, sub?.last_name].filter(Boolean).join(" ").trim();
}

export function findDuplicatePlayers(sub, players = []) {
  const full = norm(submissionFullName(sub));
  const prefFull = sub?.preferred_name
    ? norm(`${sub.preferred_name} ${sub.last_name || ""}`)
    : "";
  const last = norm(sub?.last_name);
  const grad = String(sub?.graduation_year || "").trim();

  if (!full) return [];

  return players.filter((p) => {
    const pName = norm(p.name);
    const pAliases = String(p.aliases || "")
      .split(",")
      .map(norm)
      .filter(Boolean);
    const pGrad = String(p.graduation_year || "").trim();

    if (pName === full || (prefFull && pName === prefFull)) return true;
    if (pAliases.includes(full) || (prefFull && pAliases.includes(prefFull))) return true;
    if (last && grad && pGrad === grad && pName.split(" ").pop() === last) return true;
    return false;
  });
}

const shortHand = (val) => {
  if (val === "Right") return "R";
  if (val === "Left") return "L";
  if (val === "Switch") return "S";
  return "";
};

const combineEmails = (...vals) => {
  const set = new Set();
  vals.forEach((v) => {
    String(v || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .forEach((e) => set.add(e));
  });
  return [...set].join(", ");
};

const combineList = (...vals) => {
  const set = new Set();
  vals.forEach((v) => {
    String(v || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((item) => set.add(item));
  });
  return [...set].join(", ");
};

export function playerPayloadFromSubmission(sub, sportsList = []) {
  const fullName = submissionFullName(sub);
  const guardianNames = [sub.parent1_name, sub.parent2_name].filter(Boolean).join(", ");
  const guardianEmails = combineEmails(sub.parent1_email, sub.parent2_email);
  const ownerEmails = combineEmails(sub.parent1_email, sub.parent2_email, sub.player_email);
  const prefPositions = [
    ...(Array.isArray(sub.preferred_baseball_positions) ? sub.preferred_baseball_positions : []),
    ...(Array.isArray(sub.preferred_basketball_positions) ? sub.preferred_basketball_positions : []),
  ];

  // Pick a primary Sport record id if available
  const firstSportKey = Array.isArray(sub.sports_interested) ? sub.sports_interested[0] : "";
  const matchedSport = sportsList.find(
    (s) => String(s.name || "").toLowerCase() === String(firstSportKey || "").toLowerCase()
  );

  const isAlumni = sub.submission_type === "alumni";

  return {
    name: fullName,
    preferred_name: sub.preferred_name || "",
    status: isAlumni ? "alumni" : "active",
    active: !isAlumni,
    sport: matchedSport?.id || "",
    date_of_birth: sub.date_of_birth || "",
    current_school: sub.current_school || "",
    school: sub.current_school || "",
    grade_level: sub.grade_level || "",
    graduation_year: sub.graduation_year || "",
    height: sub.height || "",
    weight: sub.weight || "",
    sports_interested: Array.isArray(sub.sports_interested) ? sub.sports_interested : [],
    throwing_hand: sub.throwing_hand || "",
    batting_hand: sub.batting_hand || "",
    throws: shortHand(sub.throwing_hand),
    bats: shortHand(sub.batting_hand),
    preferred_baseball_positions: Array.isArray(sub.preferred_baseball_positions)
      ? sub.preferred_baseball_positions
      : [],
    preferred_basketball_positions: Array.isArray(sub.preferred_basketball_positions)
      ? sub.preferred_basketball_positions
      : [],
    positions: prefPositions.join(", "),
    parent1_name: sub.parent1_name || "",
    parent1_email: (sub.parent1_email || "").toLowerCase(),
    parent1_phone: sub.parent1_phone || "",
    parent2_name: sub.parent2_name || "",
    parent2_email: (sub.parent2_email || "").toLowerCase(),
    parent2_phone: sub.parent2_phone || "",
    player_email: (sub.player_email || "").toLowerCase(),
    player_phone: sub.player_phone || "",
    guardian_names: guardianNames,
    guardian_emails: guardianEmails,
    guardian_phone: sub.parent1_phone || sub.parent2_phone || "",
    owner_emails: ownerEmails,
    allow_photos: sub.allow_photos !== false,
    allow_trading_cards: sub.allow_trading_cards !== false,
    allow_profile_visibility: sub.allow_profile_visibility !== false,
  };
}

// Safely merges contact, physical, and preferred-position fields into an existing Player
// without overwriting historical stats, photos, jersey numbers, awards, or trading cards.
export function mergePayloadFromSubmission(existing, sub) {
  const nextGuardianNames = combineList(existing.guardian_names, sub.parent1_name, sub.parent2_name);
  const nextGuardianEmails = combineEmails(
    existing.guardian_emails,
    sub.parent1_email,
    sub.parent2_email
  );
  const nextOwnerEmails = combineEmails(
    existing.owner_emails,
    sub.parent1_email,
    sub.parent2_email,
    sub.player_email
  );

  const patch = {
    preferred_name: sub.preferred_name || existing.preferred_name || "",
    date_of_birth: sub.date_of_birth || existing.date_of_birth || "",
    current_school: sub.current_school || existing.current_school || existing.school || "",
    school: sub.current_school || existing.school || existing.current_school || "",
    grade_level: sub.grade_level || existing.grade_level || "",
    graduation_year: sub.graduation_year || existing.graduation_year || "",
    height: sub.height || existing.height || "",
    weight: sub.weight || existing.weight || "",
    sports_interested:
      Array.isArray(sub.sports_interested) && sub.sports_interested.length
        ? [...new Set([...(existing.sports_interested || []), ...sub.sports_interested])]
        : existing.sports_interested || [],
    throwing_hand: sub.throwing_hand || existing.throwing_hand || "",
    batting_hand: sub.batting_hand || existing.batting_hand || "",
    throws: shortHand(sub.throwing_hand) || existing.throws || "",
    bats: shortHand(sub.batting_hand) || existing.bats || "",
    preferred_baseball_positions:
      Array.isArray(sub.preferred_baseball_positions) && sub.preferred_baseball_positions.length
        ? sub.preferred_baseball_positions
        : existing.preferred_baseball_positions || [],
    preferred_basketball_positions:
      Array.isArray(sub.preferred_basketball_positions) && sub.preferred_basketball_positions.length
        ? sub.preferred_basketball_positions
        : existing.preferred_basketball_positions || [],
    parent1_name: sub.parent1_name || existing.parent1_name || "",
    parent1_email: (sub.parent1_email || existing.parent1_email || "").toLowerCase(),
    parent1_phone: sub.parent1_phone || existing.parent1_phone || "",
    parent2_name: sub.parent2_name || existing.parent2_name || "",
    parent2_email: (sub.parent2_email || existing.parent2_email || "").toLowerCase(),
    parent2_phone: sub.parent2_phone || existing.parent2_phone || "",
    player_email: (sub.player_email || existing.player_email || "").toLowerCase(),
    player_phone: sub.player_phone || existing.player_phone || "",
    guardian_names: nextGuardianNames,
    guardian_emails: nextGuardianEmails,
    guardian_phone: sub.parent1_phone || existing.guardian_phone || "",
    owner_emails: nextOwnerEmails,
    allow_photos: sub.allow_photos !== false,
    allow_trading_cards: sub.allow_trading_cards !== false,
    allow_profile_visibility: sub.allow_profile_visibility !== false,
  };

  return patch;
}

export async function appendProgramAudit({
  action,
  player_id = "",
  player_name = "",
  notes = "",
  actor_email = "",
  actor_name = "",
}) {
  try {
    let email = actor_email;
    let name = actor_name;
    if (!email) {
      const me = await base44.auth.me().catch(() => null);
      email = String(me?.email || "admin@bwball.club").toLowerCase();
      name = me?.full_name || email;
    }
    await base44.entities.ProgramAuditLog.create({
      timestamp: new Date().toISOString(),
      actor_email: email,
      actor_name: name || email,
      action,
      player_id,
      player_name,
      notes,
    });
  } catch {
    // Non-blocking audit log
  }
}
