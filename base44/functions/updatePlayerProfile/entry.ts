import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Fields an approved profile owner may change. Imported statistics, club
// placement, team, season and status are never in this list: those stay
// system generated.
const EDITABLE = new Set([
  'bio',
  'school',
  'height',
  'weight',
  'bats',
  'throws',
  'primary_position',
  'secondary_position',
  'recruiting_email',
  'coach_contact',
  'academic_honors',
  'video_links',
  'social_links',
  'future_goals',
  'favorite_stats',
  'profile_photo',
  'card_photo',
  'banner_photo',
  'favorite_memory_photo',
  'recruiting_photo',
]);

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const playerId = body.player_id;
    if (!playerId) return Response.json({ error: 'player_id is required' }, { status: 400 });

    // Service-role read: owner_emails is field-locked from regular member gets
    const player = await base44.asServiceRole.entities.Player.get(playerId).catch((e) =>
      e.status === 404 || e.status === 403 ? null : Promise.reject(e)
    );
    if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

    const email = String(user.email || '').toLowerCase();
    const owners = String(player.owner_emails || '')
      .toLowerCase()
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const linked = new Set([
      ...owners,
      ...String(player.guardian_emails || '')
        .toLowerCase()
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      String(player.parent1_email || '').toLowerCase(),
      String(player.parent2_email || '').toLowerCase(),
      String(player.player_email || '').toLowerCase(),
    ]);
    const isAdmin = user.role === 'admin';

    if (!isAdmin && !linked.has(email)) {
      return Response.json({ error: 'Not an approved owner of this player' }, { status: 403 });
    }

    const changes = {};
    Object.entries(body.changes || {}).forEach(([key, value]) => {
      if (!EDITABLE.has(key)) return;
      changes[key] = value === null || value === undefined ? '' : String(value);
    });

    if (!Object.keys(changes).length) {
      return Response.json({ error: 'No editable fields provided' }, { status: 400 });
    }

    const updated = await base44.asServiceRole.entities.Player.update(playerId, changes);
    return Response.json({ player: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}