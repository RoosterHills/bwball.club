export const EVENT_TYPES = [
  "Practice",
  "Game",
  "Tournament",
  "Parent Meeting",
  "Coach Meeting",
  "Volunteer Meeting",
];

export const VISIBILITY_SCOPES = [
  { key: "public", label: "Public (Everyone + Public Feeds)" },
  { key: "team_member", label: "Team Members Only" },
  { key: "staff_only", label: "Coaches & Staff Only" },
  { key: "admin_only", label: "Admins Only" },
];

export const legacyTypeFor = (eventType = "") => {
  const lower = String(eventType).toLowerCase();
  if (lower.includes("game")) return "game";
  if (lower.includes("tournament")) return "tournament";
  if (lower.includes("meeting")) return "meeting";
  if (lower.includes("practice")) return "practice";
  return "other";
};

export const eventTypeLabel = (event = {}) => {
  if (event.event_type) return event.event_type;
  const t = String(event.type || "practice").toLowerCase();
  if (t === "game") return "Game";
  if (t === "tournament") return "Tournament";
  if (t === "meeting") return "Parent Meeting";
  return "Practice";
};

export const eventTypeColor = (eventType = "") => {
  const lower = String(eventType).toLowerCase();
  if (lower.includes("game")) return "border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300";
  if (lower.includes("tournament")) return "border-purple-600/40 bg-purple-600/10 text-purple-700 dark:text-purple-300";
  if (lower.includes("coach") || lower.includes("volunteer")) return "border-amber-600/40 bg-amber-600/10 text-amber-800 dark:text-amber-300";
  if (lower.includes("parent")) return "border-sky-600/40 bg-sky-600/10 text-sky-700 dark:text-sky-300";
  return "border-accent/40 bg-accent/10 text-accent";
};

export const isEventCancelled = (event = {}) => Boolean(event?.is_cancelled);

/** Eagle Red cancelled badge classes */
export const CANCELLED_BADGE =
  "inline-flex items-center gap-1 border border-[hsl(var(--destructive)/0.45)] bg-[hsl(var(--destructive)/0.12)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--destructive))]";

export const parseMeta = (value) => {
  if (!value) return {};
  if (typeof value === "object") return value;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

export const eventStart = (event) => {
  if (!event || typeof event !== "object") return "";
  return event.start_at || event.start || "";
};

export const eventEnd = (event) => {
  if (!event || typeof event !== "object") return "";
  if (event.end_at) return event.end_at;
  const start = new Date(eventStart(event));
  if (Number.isNaN(start.getTime())) return "";
  return new Date(start.getTime() + 90 * 60 * 1000).toISOString();
};

/** Drop null/malformed rows before sort/map (guards deleted or partial feed items). */
export const validEvents = (events = []) =>
  (Array.isArray(events) ? events : []).filter(
    (ev) => ev && typeof ev === "object" && (ev.start_at || ev.start)
  );

export const canViewEvent = (event, membership = {}) => {
  const scope = event?.visibility_scope || "public";
  if (scope === "public") return true;
  if (membership.isAdmin) return true;
  if (!membership.isApproved) return false;

  const level = membership.level || "fan";
  const isStaff = ["coach", "team_admin", "org_admin"].includes(level);
  if (scope === "admin_only") return level === "org_admin";
  if (scope === "staff_only") return isStaff;

  if (scope === "team_member") {
    const meta = parseMeta(event.metadata);
    const teamId = meta.team_id || event.team || "";
    if (!teamId) return true;
    return isStaff || (membership.linkedTeams || []).includes(teamId);
  }
  return true;
};

export const googleMapsUrl = (location = "") =>
  location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}` : "";

const toUtcStamp = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

const eventDetailsText = (event) =>
  [
    event.notes || event.description || "",
    event.meeting_url ? `Join Google Meet: ${event.meeting_url}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

export const googleCalendarUrl = (event) => {
  const start = toUtcStamp(eventStart(event));
  const end = toUtcStamp(eventEnd(event));
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title || "BWBall Club Event",
    dates: `${start}/${end}`,
    details: eventDetailsText(event),
    location: event.location || event.meeting_url || "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const outlookCalendarUrl = (event) => {
  const start = new Date(eventStart(event));
  const end = new Date(eventEnd(event));
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title || "BWBall Club Event",
    startdt: Number.isNaN(start.getTime()) ? "" : start.toISOString(),
    enddt: Number.isNaN(end.getTime()) ? "" : end.toISOString(),
    body: eventDetailsText(event),
    location: event.location || event.meeting_url || "",
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
};

const escapeIcs = (value) =>
  String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");

export function downloadEventIcs(event) {
  const dtStamp = toUtcStamp(new Date().toISOString());
  const dtStart = toUtcStamp(eventStart(event));
  const dtEnd = toUtcStamp(eventEnd(event));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BWBall.club//Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${event.id || Date.now()}@bwball.club`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SEQUENCE:${Number(event.sequence) || 1}`,
    isEventCancelled(event) ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    `SUMMARY:${escapeIcs(event.title || "BWBall Club Event")}`,
    event.location ? `LOCATION:${escapeIcs(event.location)}` : "",
    eventDetailsText(event) ? `DESCRIPTION:${escapeIcs(eventDetailsText(event))}` : "",
    event.meeting_url ? `URL:${event.meeting_url}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  const blob = new Blob([`${lines.join("\r\n")}\r\n`], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const slug = String(event.title || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  link.href = url;
  link.download = `${slug}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const icsFeedHttpUrl = (token) => {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://bwball.club";
  return `${origin}/api/functions/getIcsFeed?token=${encodeURIComponent(token)}`;
};

export const icsFeedWebcalUrl = (token) =>
  icsFeedHttpUrl(token).replace(/^https?:\/\//i, "webcal://");
