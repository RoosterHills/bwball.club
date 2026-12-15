import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);

const emailList = (val: unknown) =>
  String(val || '')
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const isStaffUser = (user: Record<string, unknown> | null) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const level = String(user.access_level || '');
  return level === 'org_admin' || level === 'team_admin' || level === 'coach';
};

const playerEmails = (player: Record<string, unknown>) =>
  new Set([
    ...emailList(player.owner_emails),
    ...emailList(player.guardian_emails),
    ...emailList(player.parent1_email),
    ...emailList(player.parent2_email),
    ...emailList(player.player_email),
  ]);

const isLinkedToEmail = (player: Record<string, unknown>, email: string) => {
  if (!email) return false;
  return playerEmails(player).has(email);
};

const SENSITIVE_KEYS = [
  'guardian_names',
  'guardian_emails',
  'guardian_phone',
  'parent1_name',
  'parent1_email',
  'parent1_phone',
  'parent2_name',
  'parent2_email',
  'parent2_phone',
  'player_email',
  'player_phone',
  'date_of_birth',
  'notes',
  'documents',
  'owner_emails',
  'recruiting_email',
  'coach_contact',
] as const;

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '').trim().toLowerCase();
    const email = String(user.email || '').toLowerCase();
    const staff = isStaffUser(user as Record<string, unknown>);

    if (action === 'check_access') {
      const playerId = String(body.player_id || '').trim();
      if (!playerId) return Response.json({ error: 'player_id is required' }, { status: 400 });

      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      const player = players[0];
      if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

      const linked = isLinkedToEmail(player, email);
      const canSeePii = staff || linked;
      const ownerEmails = emailList(player.owner_emails);

      return Response.json({
        ok: true,
        is_staff: staff,
        is_owner: linked || ownerEmails.includes(email),
        can_see_pii: canSeePii,
        owner_count: ownerEmails.length,
        allow_profile_visibility: player.allow_profile_visibility !== false,
        allow_photos: player.allow_photos !== false,
        allow_trading_cards: player.allow_trading_cards !== false,
      });
    }

    if (action === 'get_sensitive') {
      const playerId = String(body.player_id || '').trim();
      if (!playerId) return Response.json({ error: 'player_id is required' }, { status: 400 });

      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      const player = players[0];
      if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

      const linked = isLinkedToEmail(player, email);
      if (!staff && !linked) {
        return Response.json({ error: 'Not authorized to view family contact fields.' }, { status: 403 });
      }

      const sensitive: Record<string, unknown> = {};
      for (const key of SENSITIVE_KEYS) {
        sensitive[key] = player[key] ?? '';
      }

      return Response.json({
        ok: true,
        is_staff: staff,
        is_owner: linked,
        sensitive,
      });
    }

    if (action === 'my_athletes') {
      const all = rows(
        await base44.asServiceRole.entities.Player.list('name', 800)
      ) as Array<Record<string, unknown>>;

      const linkedTeams = Array.isArray(user.linked_teams)
        ? (user.linked_teams as string[]).map(String)
        : [];

      const mine = all.filter((p) => {
        if (p.team && linkedTeams.includes(String(p.team))) return true;
        return isLinkedToEmail(p, email);
      });

      // Safe roster projection — never return other families' PII
      const athletes = mine.map((p) => ({
        id: String(p.id || ''),
        name: String(p.name || ''),
        preferred_name: String(p.preferred_name || ''),
        team: String(p.team || ''),
        sport: String(p.sport || ''),
        jersey_number: String(p.jersey_number || ''),
        positions: String(p.positions || ''),
        graduation_year: String(p.graduation_year || ''),
        photo: String(p.photo || p.profile_photo || ''),
        profile_photo: String(p.profile_photo || ''),
        status: String(p.status || ''),
        active: p.active !== false,
        allow_profile_visibility: p.allow_profile_visibility !== false,
        allow_photos: p.allow_photos !== false,
        allow_trading_cards: p.allow_trading_cards !== false,
      }));

      return Response.json({ ok: true, athletes });
    }

    return Response.json({ error: 'Unknown privacy action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
