import { base44 } from "@/api/base44Client";
import { eventStart, parseMeta } from "@/lib/calendarUtils";

const formatWhen = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso || "");
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const auditNotes = (event, teamLabel = "") => {
  const meta = parseMeta(event?.metadata);
  const team = teamLabel || meta.team_id || event?.team || "program-wide";
  return [
    `Event ID: ${event?.id || ""}`,
    `Title: ${event?.title || ""}`,
    `Team: ${team}`,
    `When: ${formatWhen(eventStart(event))}`,
  ].join(" · ");
};

async function writeProgramAudit({ action, event, teamLabel = "", actor }) {
  try {
    let email = actor?.email || "";
    let name = actor?.name || "";
    if (!email) {
      const me = await base44.auth.me().catch(() => null);
      email = String(me?.email || "system").toLowerCase();
      name = me?.full_name || email;
    }
    await base44.entities.ProgramAuditLog.create({
      timestamp: new Date().toISOString(),
      actor_email: email,
      actor_name: name || email,
      action,
      notes: auditNotes(event, teamLabel),
    });
  } catch {
    // Audit is best-effort — never block cancel/delete.
  }
}

/** Soft-cancel: keep on schedule, bump SEQUENCE, STATUS:CANCELLED in feeds. */
export async function cancelCalendarEvent(event, { teamLabel = "", actor } = {}) {
  if (!event?.id) throw new Error("Missing event");
  const nextSeq = (Number(event.sequence) || 1) + 1;
  const updated = await base44.entities.Event.update(event.id, {
    is_cancelled: true,
    sequence: nextSeq,
  });
  await writeProgramAudit({ action: "cancel_event", event, teamLabel, actor });
  return { ...event, ...updated, is_cancelled: true, sequence: nextSeq };
}

/** Clear soft-cancel and bump SEQUENCE so subscribers restore the event. */
export async function restoreCalendarEvent(event, { teamLabel = "", actor } = {}) {
  if (!event?.id) throw new Error("Missing event");
  const nextSeq = (Number(event.sequence) || 1) + 1;
  const updated = await base44.entities.Event.update(event.id, {
    is_cancelled: false,
    sequence: nextSeq,
  });
  await writeProgramAudit({ action: "restore_event", event, teamLabel, actor });
  return { ...event, ...updated, is_cancelled: false, sequence: nextSeq };
}

/** Hard delete for mistakes/duplicates. */
export async function deleteCalendarEvent(event, { teamLabel = "", actor } = {}) {
  if (!event?.id) throw new Error("Missing event");
  await writeProgramAudit({ action: "delete_event", event, teamLabel, actor });
  await base44.entities.Event.delete(event.id);
  return true;
}

export const deleteConfirmCopy = (event, teamLabel = "") => {
  if (!event) return "Delete this event? This permanently removes it from the schedule.";
  const title = event.title || "this event";
  const when = formatWhen(eventStart(event));
  const team = teamLabel ? ` · ${teamLabel}` : "";
  return `Delete "${title}" (${when}${team})? This permanently removes it from the schedule.`;
};
