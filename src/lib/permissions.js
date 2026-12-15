export const ROLE_OPTIONS = [
  { key: "owner", label: "Owner" },
  { key: "admin", label: "Admin" },
  { key: "coach", label: "Coach" },
  { key: "parent", label: "Parent" },
  { key: "player", label: "Player" },
  { key: "volunteer", label: "Volunteer" },
];

export const ROLE_LABELS = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.key, r.label]));

const LEGACY_TO_ROLE = {
  org_admin: "admin",
  team_admin: "admin",
  coach: "coach",
  parent: "parent",
  player: "player",
  volunteer: "volunteer",
};

export const normalizeRoles = (record = {}) => {
  const out = new Set();
  if (Array.isArray(record.roles)) {
    record.roles.forEach((r) => {
      const k = String(r || "").trim().toLowerCase();
      if (k) out.add(k);
    });
  }
  if (record.role === "admin") out.add("admin");
  const legacy = LEGACY_TO_ROLE[String(record.base_role || record.access_level || "").toLowerCase()];
  if (legacy) out.add(legacy);
  return [...out];
};

export const normalizeTeamIds = (record = {}) => {
  const out = new Set();
  if (Array.isArray(record.team_ids)) {
    record.team_ids.forEach((id) => {
      if (id) out.add(String(id));
    });
  }
  if (Array.isArray(record.linked_teams)) {
    record.linked_teams.forEach((id) => {
      if (id) out.add(String(id));
    });
  }
  if (record.scope) out.add(String(record.scope));
  return [...out];
};

// Auto-derive capabilities from selected roles:
// - owner / admin: all capabilities enabled for entire program
// - coach: all capabilities enabled for all selected team_ids
// - volunteer: optional toggles preserved
export const deriveCapabilities = (roles = [], current = {}) => {
  const set = new Set(roles);
  const isOrgPower = set.has("owner") || set.has("admin");
  const isCoach = set.has("coach");
  const isVolunteer = set.has("volunteer");

  if (isOrgPower || isCoach) {
    return {
      can_create_events: true,
      can_generate_meet: true,
      can_send_emails: true,
      autoDerived: true,
      isOrgPower,
    };
  }

  if (isVolunteer) {
    return {
      can_create_events: Boolean(current.can_create_events),
      can_generate_meet: Boolean(current.can_generate_meet),
      can_send_emails: Boolean(current.can_send_emails),
      autoDerived: false,
      isOrgPower: false,
    };
  }

  return {
    can_create_events: false,
    can_generate_meet: false,
    can_send_emails: false,
    autoDerived: false,
    isOrgPower: false,
  };
};

// Map multi-role array back to highest legacy access_level for backward compatibility
export const legacyLevelForRoles = (roles = []) => {
  const set = new Set(roles);
  if (set.has("owner") || set.has("admin")) return "org_admin";
  if (set.has("coach")) return "coach";
  if (set.has("parent")) return "parent";
  if (set.has("player")) return "player";
  return "fan";
};

/**
 * Who may delete a saved TradingCard:
 * - owner / admin: any card in the program
 * - coach: only cards for players on their assigned team(s) (or "program")
 * - parent / player / volunteer: never
 */
export const canDeleteTradingCard = (ctx = {}, card = {}, player = null) => {
  const roles = new Set(Array.isArray(ctx.roles) ? ctx.roles : []);
  const teamIds = new Set((Array.isArray(ctx.teamIds) ? ctx.teamIds : []).map(String));
  const isOrgPower =
    Boolean(ctx.isAdmin) || roles.has("owner") || roles.has("admin");

  if (isOrgPower) return true;
  if (!roles.has("coach") && !ctx.isCoach) return false;

  if (teamIds.has("program")) return true;

  const cardTeam = String(card?.team || player?.team || "").trim();
  if (!cardTeam) {
    // No team on the card/player — coaches with any assigned team may clean up
    // orphaned/test cards that were never linked to a roster.
    return teamIds.size > 0;
  }
  return teamIds.has(cardTeam);
};

/**
 * Who may cancel or delete a calendar Event:
 * - owner / admin: any event across the program
 * - coach / team_admin: only events for their assigned team(s) (or "program")
 * - parent / player / fan / guest: never
 */
export const canManageEvent = (ctx = {}, event = {}) => {
  const roles = new Set(Array.isArray(ctx.roles) ? ctx.roles : []);
  const teamIds = new Set((Array.isArray(ctx.teamIds) ? ctx.teamIds : []).map(String));
  const isOrgPower =
    Boolean(ctx.isAdmin) || roles.has("owner") || roles.has("admin");

  if (isOrgPower) return true;

  const isStaffCoach =
    roles.has("coach") ||
    Boolean(ctx.isCoach) ||
    String(ctx.level || "") === "team_admin" ||
    String(ctx.level || "") === "coach";

  if (!isStaffCoach) return false;
  if (teamIds.has("program")) return true;

  let metaTeam = "";
  try {
    const raw = event?.metadata;
    const meta =
      typeof raw === "string"
        ? JSON.parse(raw || "{}")
        : raw && typeof raw === "object"
          ? raw
          : {};
    metaTeam = String(meta.team_id || "").trim();
  } catch {
    metaTeam = "";
  }
  const eventTeam = String(metaTeam || event?.team || "").trim();
  if (!eventTeam) {
    // Program-wide events — only org power (already returned) or program-scoped coaches
    return false;
  }
  return teamIds.has(eventTeam);
};
