import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);

const parseJson = (val: unknown, fallback: Record<string, unknown> = {}) => {
  if (!val) return fallback;
  if (typeof val === 'object') return val as Record<string, unknown>;
  try {
    const parsed = JSON.parse(String(val));
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
};

// RFC 5545 text escaping & 75-octet line folding
const escapeIcs = (value: unknown) =>
  String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

const foldLine = (line: string) => {
  const chunks: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    chunks.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  chunks.push(rest);
  return chunks.join('\r\n');
};

const toIcsUtc = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

const VISIBILITY_RANK: Record<string, number> = {
  public: 0,
  team_member: 1,
  staff_only: 2,
  admin_only: 3,
};

export default async function (req: Request) {
  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get('token') || '').trim();
    if (!token) {
      return new Response('Missing calendar feed token', { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const subs = rows(
      await base44.asServiceRole.entities.CalendarSubscription.filter({
        feed_token: token,
        is_active: true,
      })
    ) as Array<{
      id: string;
      tenant_slug: string;
      user_email?: string;
      label: string;
      filter_criteria?: string;
    }>;

    const sub = subs[0];
    if (!sub) {
      return new Response('Calendar feed not found or inactive', { status: 404 });
    }

    const criteria = parseJson(sub.filter_criteria, {});
    const tenantSlug = sub.tenant_slug || 'bwball';
    const maxVis = sub.user_email
      ? VISIBILITY_RANK[String(criteria.max_visibility || 'team_member')] ?? 1
      : 0; // Public feeds strictly include visibility_scope === 'public'

    const allEvents = rows(
      await base44.asServiceRole.entities.Event.list('start', 500)
    ) as Array<{
      id: string;
      tenant_slug?: string;
      title: string;
      event_type?: string;
      type?: string;
      team?: string;
      location?: string;
      start?: string;
      start_at?: string;
      end_at?: string;
      timezone?: string;
      description?: string;
      notes?: string;
      meeting_url?: string;
      visibility_scope?: string;
      metadata?: string;
      sequence?: number;
      is_cancelled?: boolean;
    }>;

    const filtered = allEvents.filter((ev) => {
      if ((ev.tenant_slug || 'bwball') !== tenantSlug) return false;

      const vis = ev.visibility_scope || 'public';
      if ((VISIBILITY_RANK[vis] ?? 0) > maxVis) return false;

      const meta = parseJson(ev.metadata, {});
      const evTeam = String(meta.team_id || ev.team || '');
      const evSport = String(meta.sport || '');
      const evSeason = String(meta.season || '');

      if (criteria.team_id && evTeam && evTeam !== String(criteria.team_id)) return false;
      if (criteria.team_id && !evTeam) {
        // Include org-wide events unless explicitly excluded
        if (criteria.exclude_org_wide) return false;
      }
      if (criteria.sport && evSport && evSport.toLowerCase() !== String(criteria.sport).toLowerCase()) return false;
      if (criteria.season && evSeason && evSeason.toLowerCase() !== String(criteria.season).toLowerCase()) return false;
      return true;
    });

    const dtStamp = toIcsUtc(new Date().toISOString());
    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BWBall.club//Multi-Tenant Calendar OS//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${escapeIcs(sub.label || 'BWBall Club')}`,
      'X-WR-TIMEZONE:America/New_York',
    ];

    for (const ev of filtered) {
      const startRaw = ev.start_at || ev.start || '';
      const dtStart = toIcsUtc(startRaw);
      if (!dtStart) continue;

      const endRaw =
        ev.end_at ||
        new Date(new Date(startRaw).getTime() + 90 * 60 * 1000).toISOString();
      const dtEnd = toIcsUtc(endRaw);

      const descParts = [
        ev.event_type || ev.type ? `Type: ${ev.event_type || ev.type}` : '',
        ev.notes || ev.description || '',
        ev.meeting_url ? `Join Google Meet: ${ev.meeting_url}` : '',
      ].filter(Boolean);

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@${tenantSlug}.bwball.club`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART:${dtStart}`);
      if (dtEnd) lines.push(`DTEND:${dtEnd}`);
      lines.push(`SEQUENCE:${Number(ev.sequence) || 1}`);
      lines.push(ev.is_cancelled ? 'STATUS:CANCELLED' : 'STATUS:CONFIRMED');
      lines.push(foldLine(`SUMMARY:${escapeIcs(ev.title)}`));
      if (ev.location) lines.push(foldLine(`LOCATION:${escapeIcs(ev.location)}`));
      if (descParts.length) lines.push(foldLine(`DESCRIPTION:${escapeIcs(descParts.join('\n\n'))}`));
      if (ev.meeting_url) lines.push(foldLine(`URL:${ev.meeting_url}`));
      lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return new Response(`${lines.join('\r\n')}\r\n`, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="${tenantSlug}-${sub.id}.ics"`,
        'Cache-Control': 'public, max-age=900',
      },
    });
  } catch (error) {
    return new Response(`Calendar feed error: ${(error as Error).message}`, { status: 500 });
  }
}
