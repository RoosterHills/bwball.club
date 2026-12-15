import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);

const FEATURED_CARD_FIELDS = [
  'featured_card_id',
  'default_card_id',
  'featured_trading_card',
  'default_trading_card',
];

type PermRow = {
  roles?: string[];
  team_ids?: string[];
  scope?: string;
  base_role?: string;
};

function normalizeRoles(user: Record<string, unknown>, perms: PermRow[]) {
  const out = new Set<string>();
  if (user.role === 'admin') out.add('admin');
  const userRoles = Array.isArray(user.roles) ? user.roles : [];
  userRoles.forEach((r) => {
    const k = String(r || '').trim().toLowerCase();
    if (k) out.add(k);
  });
  const level = String(user.access_level || '').toLowerCase();
  if (level === 'org_admin' || level === 'team_admin') out.add('admin');
  if (level === 'coach') out.add('coach');
  perms.forEach((p) => {
    (Array.isArray(p.roles) ? p.roles : []).forEach((r) => {
      const k = String(r || '').trim().toLowerCase();
      if (k) out.add(k);
    });
    const br = String(p.base_role || '').toLowerCase();
    if (br === 'org_admin' || br === 'team_admin') out.add('admin');
    if (br === 'coach') out.add('coach');
  });
  return out;
}

function normalizeTeamIds(user: Record<string, unknown>, perms: PermRow[]) {
  const out = new Set<string>();
  const linked = Array.isArray(user.linked_teams) ? user.linked_teams : [];
  linked.forEach((id) => {
    if (id) out.add(String(id));
  });
  perms.forEach((p) => {
    const teams = Array.isArray(p.team_ids) && p.team_ids.length
      ? p.team_ids
      : p.scope
        ? [p.scope]
        : [];
    teams.forEach((id) => {
      if (id) out.add(String(id));
    });
  });
  return out;
}

function canDelete(
  roles: Set<string>,
  teamIds: Set<string>,
  cardTeam: string
) {
  if (roles.has('owner') || roles.has('admin')) return true;
  if (!roles.has('coach')) return false;
  if (teamIds.has('program')) return true;
  if (!cardTeam) return teamIds.size > 0;
  return teamIds.has(cardTeam);
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const cardId = String(body.card_id || body.id || '').trim();
    if (!cardId) {
      return Response.json({ error: 'card_id is required.' }, { status: 400 });
    }

    const card = (await base44.asServiceRole.entities.TradingCard.get(cardId).catch(() => null)) as
      | Record<string, unknown>
      | null;
    if (!card?.id) {
      return Response.json({ error: 'Trading card not found.' }, { status: 404 });
    }

    const playerId = String(card.player || '').trim();
    let player: Record<string, unknown> | null = null;
    if (playerId) {
      player = (await base44.asServiceRole.entities.Player.get(playerId).catch(() => null)) as
        | Record<string, unknown>
        | null;
    }

    const email = String(user.email || '').toLowerCase();
    const perms = rows(
      await base44.asServiceRole.entities.UserPermission.filter({
        tenant_slug: 'bwball',
        user_email: email,
      })
    ) as PermRow[];

    const roles = normalizeRoles(user as Record<string, unknown>, perms);
    const teamIds = normalizeTeamIds(user as Record<string, unknown>, perms);
    const cardTeam = String(card.team || player?.team || '').trim();

    if (!canDelete(roles, teamIds, cardTeam)) {
      return Response.json(
        { error: 'You do not have permission to delete this trading card.' },
        { status: 403 }
      );
    }

    // Capture metadata before delete for the audit trail
    const playerName = String(card.player_name || player?.name || 'Unknown player');
    const season = String(card.season || card.edition || '');
    const cardType = String(card.card_type || '');
    const sport = String(card.sport || '');

    await base44.asServiceRole.entities.TradingCard.delete(cardId);

    // If this card was marked as a player's featured/default card, fall back
    // to the next remaining saved card (or clear the reference).
    let featuredFallbackId: string | null = null;
    if (player?.id) {
      const pointingFields = FEATURED_CARD_FIELDS.filter(
        (field) => String(player?.[field] || '') === cardId
      );

      if (pointingFields.length) {
        const remaining = rows(
          await base44.asServiceRole.entities.TradingCard.filter(
            { player: String(player.id) },
            '-created_date'
          )
        ) as Array<{ id?: string }>;
        featuredFallbackId = remaining[0]?.id || null;
        const patch: Record<string, string | null> = {};
        pointingFields.forEach((field) => {
          patch[field] = featuredFallbackId;
        });
        await base44.asServiceRole.entities.Player.update(String(player.id), patch).catch(() => {});
      }
    }

    const noteParts = [
      `Deleted trading card ${cardId}`,
      `type=${cardType || '—'}`,
      `season=${season || '—'}`,
      `sport=${sport || '—'}`,
    ];
    if (featuredFallbackId) noteParts.push(`featured_fallback=${featuredFallbackId}`);

    await base44.asServiceRole.entities.ProgramAuditLog.create({
      timestamp: new Date().toISOString(),
      actor_email: email,
      actor_name: String(user.full_name || user.email || 'Staff'),
      action: 'delete_trading_card',
      player_id: playerId,
      player_name: playerName,
      notes: noteParts.join(' · '),
    }).catch(() => {});

    return Response.json({
      ok: true,
      deleted_id: cardId,
      featured_fallback_id: featuredFallbackId,
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
