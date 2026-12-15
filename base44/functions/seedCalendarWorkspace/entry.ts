import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);

const randomToken = (prefix: string) =>
  `${prefix}-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

/** Build plus-addressed reply tags from WORKSPACE_IMPERSONATE_EMAIL (no hardcoded personal emails). */
function plusTag(tag: string) {
  const email = String(Deno.env.get('WORKSPACE_IMPERSONATE_EMAIL') || '').trim().toLowerCase();
  const at = email.indexOf('@');
  if (at < 1) return `noreply+${tag}@bwball.club`;
  return `${email.slice(0, at)}+${tag}@${email.slice(at + 1)}`;
}

function defaultTenants() {
  return [
    { slug: 'bwball', sender_name: 'BWBall Club', reply_to_tag: plusTag('bwball'), is_active: true },
    { slug: 'crewlink', sender_name: 'CrewLink', reply_to_tag: plusTag('crewlink'), is_active: true },
    { slug: 'familyops', sender_name: 'FamilyOps', reply_to_tag: plusTag('familyops'), is_active: true },
    { slug: 'subpar', sender_name: 'SubPar Disc Golf', reply_to_tag: plusTag('subpar'), is_active: true },
    { slug: 'capital-canine', sender_name: 'Capital Canine', reply_to_tag: plusTag('canine'), is_active: false },
  ];
}

// Admin-only idempotent seed for Tenants and BWBall.club public calendar feeds.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user || (user.role !== 'admin' && user.access_level !== 'org_admin')) {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    const existingTenants = rows(await base44.asServiceRole.entities.Tenant.list('-created_date', 100)) as Array<{
      id: string;
      slug: string;
    }>;
    const tenantMap = new Map(existingTenants.map((t) => [t.slug, t]));

    let tenantsCreated = 0;
    for (const def of defaultTenants()) {
      if (!tenantMap.has(def.slug)) {
        await base44.asServiceRole.entities.Tenant.create(def);
        tenantsCreated += 1;
      }
    }

    // Seed public CalendarSubscription feeds for Entire Program + every active BWBall.club Team
    const existingSubs = rows(
      await base44.asServiceRole.entities.CalendarSubscription.filter({ tenant_slug: 'bwball' })
    ) as Array<{ id: string; label: string; filter_criteria?: string; user_email?: string }>;

    const publicSubs = existingSubs.filter((s) => !s.user_email);
    const hasProgram = publicSubs.some((s) => {
      try {
        const c = JSON.parse(s.filter_criteria || '{}');
        return !c.team_id;
      } catch {
        return false;
      }
    });

    let feedsCreated = 0;
    if (!hasProgram) {
      await base44.asServiceRole.entities.CalendarSubscription.create({
        tenant_slug: 'bwball',
        user_email: '',
        feed_token: randomToken('bwball-all'),
        label: 'BWBall Club — Entire Program',
        filter_criteria: JSON.stringify({ max_visibility: 'public' }),
        is_active: true,
      });
      feedsCreated += 1;
    }

    const teams = rows(await base44.asServiceRole.entities.Team.list('sort_order', 100)) as Array<{
      id: string;
      name: string;
      age_group?: string;
      slug?: string;
      active?: boolean;
      archived?: boolean;
    }>;

    const existingTeamIds = new Set(
      publicSubs
        .map((s) => {
          try {
            return JSON.parse(s.filter_criteria || '{}').team_id || '';
          } catch {
            return '';
          }
        })
        .filter(Boolean)
    );

    for (const team of teams) {
      if (team.active === false || team.archived) continue;
      if (existingTeamIds.has(team.id)) continue;
      const label = [team.age_group, team.name].filter(Boolean).join(' ') || team.name;
      await base44.asServiceRole.entities.CalendarSubscription.create({
        tenant_slug: 'bwball',
        user_email: '',
        feed_token: randomToken(`bw-${(team.slug || team.id).slice(0, 8)}`),
        label: `BWBall Club — ${label}`,
        filter_criteria: JSON.stringify({ team_id: team.id, max_visibility: 'public' }),
        is_active: true,
      });
      feedsCreated += 1;
    }

    // Seed owner/admin permissions for the invoking admin + optional WORKSPACE_OWNER_EMAIL.
    // Never hardcode a personal email for privilege grants.
    const activeTeamIds = teams
      .filter((t) => t.active !== false && !t.archived)
      .map((t) => t.id);
    const envOwner = String(
      Deno.env.get('WORKSPACE_OWNER_EMAIL') || Deno.env.get('WORKSPACE_IMPERSONATE_EMAIL') || ''
    )
      .trim()
      .toLowerCase();
    const ownerEmails = [envOwner, String(user.email || '').trim().toLowerCase()].filter(
      (val, idx, arr) => Boolean(val) && val.includes('@') && arr.indexOf(val) === idx
    );

    let permissionsSeeded = 0;
    for (const ownerEmail of ownerEmails) {
      const existing = rows(
        await base44.asServiceRole.entities.UserPermission.filter({
          tenant_slug: 'bwball',
          user_email: ownerEmail,
        })
      ) as Array<{ id: string }>;

      const permPayload = {
        tenant_slug: 'bwball',
        user_email: ownerEmail,
        roles: ['owner', 'admin', 'coach', 'parent'],
        team_ids: ['program', ...activeTeamIds],
        base_role: 'org_admin',
        scope: 'program',
        can_create_events: true,
        can_generate_meet: true,
        can_send_emails: true,
      };

      if (existing[0]?.id) {
        await base44.asServiceRole.entities.UserPermission.update(existing[0].id, permPayload);
      } else {
        await base44.asServiceRole.entities.UserPermission.create(permPayload);
      }
      permissionsSeeded += 1;
    }

    return Response.json({
      ok: true,
      tenants_created: tenantsCreated,
      feeds_created: feedsCreated,
      permissions_seeded: permissionsSeeded,
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
