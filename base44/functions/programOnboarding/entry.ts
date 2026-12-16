import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);
const cleanStr = (val: unknown, max = 200) => String(val ?? '').trim().slice(0, max);
const cleanArr = (val: unknown, maxItems = 20) =>
  Array.isArray(val)
    ? [...new Set(val.map((v) => cleanStr(v, 60)).filter(Boolean))].slice(0, maxItems)
    : [];
const isEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
const norm = (s: unknown) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const ALLOWED_TYPES = new Set(['player', 'parent', 'coach', 'staff', 'alumni']);
const ALLOWED_THROW = new Set(['', 'Right', 'Left']);
const ALLOWED_BAT = new Set(['', 'Right', 'Left', 'Switch']);

const COMMUNITY_ROLES = new Set([
  'player',
  'parent_guardian',
  'grandparent',
  'family_member',
  'coach',
  'alumni',
  'fan_supporter',
  'other',
]);

const RELATIONSHIPS = new Set(['player', 'parent', 'grandparent', 'family_friend', 'coach', 'other']);

const COMMUNITY_TO_LEVEL: Record<string, string> = {
  player: 'player',
  parent_guardian: 'parent',
  grandparent: 'parent',
  family_member: 'parent',
  coach: 'coach',
  alumni: 'fan',
  fan_supporter: 'fan',
  other: 'fan',
};

const COMMUNITY_TO_PERM_ROLE: Record<string, string> = {
  player: 'player',
  parent_guardian: 'parent',
  grandparent: 'parent',
  family_member: 'parent',
  coach: 'coach',
  alumni: 'volunteer',
  fan_supporter: 'volunteer',
  other: 'volunteer',
};

const LEVEL_TO_COMMUNITY: Record<string, string> = {
  player: 'player',
  parent: 'parent_guardian',
  coach: 'coach',
  team_admin: 'coach',
  fan: 'fan_supporter',
};

const ACCESS_LEVEL_RANK: Record<string, number> = {
  fan: 1,
  volunteer: 1,
  player: 2,
  parent: 3,
  coach: 4,
  team_admin: 5,
  org_admin: 6,
};

/** Access levels that get Player.owner_emails (claim / edit / press cards). Fans never get this. */
const OWNER_EMAIL_LEVELS = new Set(['player', 'parent', 'coach', 'team_admin', 'org_admin']);

/** Community roles that become Player.owner_emails when access level is family-grade. */
const FAMILY_OWNER_ROLES = new Set(['player', 'parent_guardian', 'grandparent', 'family_member']);

function accessLevelToPermRole(level: string): string {
  const clean = String(level || '').toLowerCase();
  if (clean === 'org_admin' || clean === 'team_admin' || clean === 'admin') return 'admin';
  if (clean === 'coach') return 'coach';
  if (clean === 'parent') return 'parent';
  if (clean === 'player') return 'player';
  return 'volunteer';
}

function mergeAccessLevel(existing: unknown, incoming: string, isPlatformAdmin = false): string {
  if (isPlatformAdmin) return 'org_admin';
  const current = String(existing || 'fan').toLowerCase();
  const next = String(incoming || 'fan').toLowerCase();
  const currentRank = ACCESS_LEVEL_RANK[current] ?? 0;
  const nextRank = ACCESS_LEVEL_RANK[next] ?? 0;
  // Never downgrade owner / admin / coach when a join approval adds parent/player.
  return nextRank >= currentRank ? next : current;
}

function shouldGrantOwnerEmails(accessLevel: string, communityRole: string): boolean {
  const level = String(accessLevel || '').toLowerCase();
  if (level === 'fan') return false;
  if (OWNER_EMAIL_LEVELS.has(level)) return true;
  return FAMILY_OWNER_ROLES.has(communityRole);
}

function combineOwnerEmails(existing: unknown, email: string) {
  const set = new Set(
    String(existing || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (email) set.add(email);
  return [...set].join(', ');
}

function legacyLevelForRoles(roles: string[] = []) {
  const set = new Set(roles);
  if (set.has('owner') || set.has('admin')) return 'org_admin';
  if (set.has('coach')) return 'coach';
  if (set.has('parent')) return 'parent';
  if (set.has('player')) return 'player';
  return 'fan';
}

function deriveCapabilities(roles: string[] = [], current: Record<string, unknown> = {}) {
  const set = new Set(roles);
  const isOrgPower = set.has('owner') || set.has('admin');
  const isCoach = set.has('coach');
  if (isOrgPower || isCoach) {
    return { can_create_events: true, can_generate_meet: true, can_send_emails: true };
  }
  return {
    can_create_events: Boolean(current.can_create_events),
    can_generate_meet: Boolean(current.can_generate_meet),
    can_send_emails: Boolean(current.can_send_emails),
  };
}

async function upsertPermission(
  base44: { asServiceRole: { entities: Record<string, { filter: Function; create: Function; update: Function }> } },
  email: string,
  roleToAdd: string,
  teamId = ''
) {
  const clean = email.trim().toLowerCase();
  if (!clean) return;
  // Accept access levels, community roles, or permission role keys; always union.
  const mappedRole = (() => {
    const raw = String(roleToAdd || '').toLowerCase();
    if (['owner', 'admin', 'coach', 'parent', 'player', 'volunteer'].includes(raw)) return raw;
    if (raw === 'staff' || raw === 'alumni') return 'parent';
    if (raw === 'fan' || raw === 'fan_supporter' || raw === 'other') return 'volunteer';
    if (COMMUNITY_TO_PERM_ROLE[raw]) return COMMUNITY_TO_PERM_ROLE[raw];
    return accessLevelToPermRole(raw);
  })();
  const existing = rows(
    await base44.asServiceRole.entities.UserPermission.filter({
      tenant_slug: 'bwball',
      user_email: clean,
    })
  ) as Array<Record<string, unknown>>;
  const current = existing[0];
  // Union roles — never drop owner / admin / coach when adding parent or player.
  const nextRoles = [
    ...new Set([
      ...(Array.isArray(current?.roles) ? (current.roles as string[]).map(String) : []),
      mappedRole,
    ].filter(Boolean)),
  ];
  const teamIds = new Set(
    Array.isArray(current?.team_ids) ? (current.team_ids as string[]).map(String) : []
  );
  if (teamId) teamIds.add(teamId);
  const caps = deriveCapabilities(nextRoles, current || {});
  const payload = {
    tenant_slug: 'bwball',
    user_email: clean,
    roles: nextRoles,
    team_ids: [...teamIds],
    base_role: legacyLevelForRoles(nextRoles),
    scope: current?.scope || 'program',
    ...caps,
  };
  if (current?.id) {
    await base44.asServiceRole.entities.UserPermission.update(String(current.id), payload);
  } else {
    await base44.asServiceRole.entities.UserPermission.create(payload);
  }
}

async function approveUserByEmail(
  base44: { asServiceRole: { entities: Record<string, { filter: Function; update: Function }> } },
  email: string,
  accessLevel: string,
  linkedTeamIds: string | string[] = ''
) {
  const clean = email.trim().toLowerCase();
  if (!clean) return null;
  const users = rows(
    await base44.asServiceRole.entities.User.filter({ email: clean })
  ) as Array<Record<string, unknown>>;
  const match = users[0];
  if (!match?.id) return null;
  const linked = new Set(
    Array.isArray(match.linked_teams) ? (match.linked_teams as string[]).map(String) : []
  );
  const ids = Array.isArray(linkedTeamIds)
    ? linkedTeamIds
    : linkedTeamIds
      ? [String(linkedTeamIds)]
      : [];
  ids.filter(Boolean).forEach((id) => linked.add(String(id)));
  const isPlatformAdmin = String(match.role || '') === 'admin';
  const nextLevel = mergeAccessLevel(match.access_level, accessLevel || 'parent', isPlatformAdmin);
  await base44.asServiceRole.entities.User.update(String(match.id), {
    access_status: 'approved',
    access_level: nextLevel,
    linked_teams: [...linked],
  });
  return match;
}

async function ensureTeamFollow(
  base44: { asServiceRole: { entities: Record<string, { filter: Function; create: Function }> } },
  email: string,
  teamId: string,
  teamName = ''
) {
  if (!email || !teamId) return;
  const existing = rows(
    await base44.asServiceRole.entities.TeamFollow.filter({
      user_email: email,
      team: teamId,
    })
  ) as Array<Record<string, unknown>>;
  if (existing[0]?.id) return;
  await base44.asServiceRole.entities.TeamFollow.create({
    team: teamId,
    team_name: teamName || teamId,
    user_email: email,
    notify: true,
  }).catch(() => {});
}

async function ensurePlayerFollow(
  base44: { asServiceRole: { entities: Record<string, { filter: Function; create: Function }> } },
  email: string,
  playerId: string,
  playerName = '',
  teamId = ''
) {
  if (!email || !playerId) return;
  const existing = rows(
    await base44.asServiceRole.entities.PlayerFollow.filter({
      user_email: email,
      player: playerId,
    })
  ) as Array<Record<string, unknown>>;
  if (existing[0]?.id) return;
  await base44.asServiceRole.entities.PlayerFollow.create({
    player: playerId,
    player_name: playerName || playerId,
    team: teamId || undefined,
    user_email: email,
    notify: true,
  }).catch(() => {});
}

/** Resolve team ids + wire fan/family links after a join request is approved. */
async function applyJoinFollowLinks(
  base44: any,
  opts: {
    email: string;
    communityRole: string;
    accessLevel: string;
    playerId?: string;
    teamId?: string;
    sportId?: string;
  }
) {
  const email = opts.email.trim().toLowerCase();
  const communityRole = opts.communityRole || 'parent_guardian';
  // Coach/admin Grant dropdown wins; community_role is the fallback from the request form.
  const accessLevel =
    opts.accessLevel || COMMUNITY_TO_LEVEL[communityRole] || 'parent';
  const permRole =
    accessLevelToPermRole(accessLevel) ||
    COMMUNITY_TO_PERM_ROLE[communityRole] ||
    'parent';
  const playerId = String(opts.playerId || '');
  const sportId = String(opts.sportId || '');
  let teamId = String(opts.teamId || '');

  const teamIds = new Set<string>();
  if (teamId) teamIds.add(teamId);

  let playerName = '';
  let playerTeam = '';
  if (playerId) {
    const players = rows(
      await base44.asServiceRole.entities.Player.filter({ id: playerId })
    ) as Array<Record<string, unknown>>;
    const player = players[0];
    if (player?.id) {
      playerName = String(player.name || '');
      playerTeam = String(player.team || '');
      if (playerTeam) teamIds.add(playerTeam);
      if (!teamId && playerTeam) teamId = playerTeam;
    }
  }

  if (sportId) {
    const teamsRaw = await base44.asServiceRole.entities.Team.list('name', 200);
    const teams = rows(teamsRaw) as Array<Record<string, unknown>>;
    teams
      .filter((t) => String(t.sport || '') === sportId)
      .forEach((t) => {
        if (t.id) teamIds.add(String(t.id));
      });
  }

  const uniqueTeams = [...teamIds];

  if (uniqueTeams.length) {
    for (const tid of uniqueTeams) {
      await upsertPermission(base44, email, permRole, tid);
    }
  } else {
    await upsertPermission(base44, email, permRole, '');
  }

  const existingUser = await approveUserByEmail(base44, email, accessLevel, uniqueTeams);

  // Player / parent (and coach grants) get owner_emails. Fans get a PlayerFollow only.
  if (playerId && email) {
    if (shouldGrantOwnerEmails(accessLevel, communityRole)) {
      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      if (players[0]?.id) {
        await base44.asServiceRole.entities.Player.update(String(players[0].id), {
          owner_emails: combineOwnerEmails(players[0].owner_emails, email),
        }).catch(() => {});
      }
    } else {
      await ensurePlayerFollow(base44, email, playerId, playerName, playerTeam);
    }
  }

  const teamsRaw = uniqueTeams.length
    ? await base44.asServiceRole.entities.Team.list('name', 200)
    : [];
  const teamNameById = new Map(
    (rows(teamsRaw) as Array<Record<string, unknown>>).map((t) => [
      String(t.id),
      [t.age_group, t.name].filter(Boolean).join(' ') || String(t.name || t.id),
    ])
  );
  for (const tid of uniqueTeams) {
    await ensureTeamFollow(base44, email, tid, String(teamNameById.get(tid) || tid));
  }

  return {
    existingUser,
    teamIds: uniqueTeams,
    playerId,
    sportId,
  };
}

async function canManageOnboarding(base44: any, user: Record<string, unknown> | null) {
  if (!user) return false;
  if (user.role === 'admin' || user.access_level === 'org_admin') return true;
  const perms = rows(
    await base44.asServiceRole.entities.UserPermission.filter({
      tenant_slug: 'bwball',
      user_email: String(user.email || '').toLowerCase(),
    })
  ) as Array<{ roles?: string[] }>;
  return perms.some((p) => {
    const roles = Array.isArray(p.roles) ? p.roles : [];
    return roles.includes('owner') || roles.includes('admin') || roles.includes('coach');
  });
}

function inviteExpired(inv: Record<string, unknown>) {
  return inv.expires_at && !Number.isNaN(new Date(String(inv.expires_at)).getTime())
    ? new Date(String(inv.expires_at)).getTime() < Date.now()
    : false;
}

async function loadInviteByToken(base44: any, token: string) {
  const found = rows(
    await base44.asServiceRole.entities.Invitation.filter({ token })
  ) as Array<Record<string, unknown>>;
  return found[0] || null;
}

async function safePlayerPreview(base44: any, playerId: string) {
  if (!playerId) return null;
  const players = rows(
    await base44.asServiceRole.entities.Player.filter({ id: playerId })
  ) as Array<Record<string, unknown>>;
  const player = players[0];
  if (!player) return null;

  let teamName = '';
  let sportName = '';
  if (player.team) {
    const teams = rows(
      await base44.asServiceRole.entities.Team.filter({ id: String(player.team) })
    ) as Array<{ name?: string; age_group?: string }>;
    const team = teams[0];
    teamName = [team?.age_group, team?.name].filter(Boolean).join(' · ');
  }
  if (player.sport) {
    const sports = rows(
      await base44.asServiceRole.entities.Sport.filter({ id: String(player.sport) })
    ) as Array<{ name?: string }>;
    sportName = String(sports[0]?.name || '');
  } else if (Array.isArray(player.sports_interested) && player.sports_interested.length) {
    sportName = (player.sports_interested as string[]).join(', ');
  }

  // Youth safety: never expose jersey, Varsity/JV, awards, captain, guardian contacts
  return {
    id: String(player.id || ''),
    name: String(player.name || ''),
    preferred_name: String(player.preferred_name || ''),
    graduation_year: String(player.graduation_year || ''),
    team_label: teamName,
    sport_label: sportName,
    season: String(player.season || ''),
    photo: String(player.profile_photo || player.photo || player.card_photo || ''),
  };
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '').trim().toLowerCase();

    // ── validate (program invite) ──────────────────────────────────────────
    if (action === 'validate') {
      const token = cleanStr(body.token, 120);
      if (!token) return Response.json({ valid: false, reason: 'missing' });

      const inv = await loadInviteByToken(base44, token);
      if (!inv) return Response.json({ valid: false, reason: 'not_found' });

      const status = String(inv.status || 'pending');
      const expired = inviteExpired(inv);

      if (status === 'revoked') return Response.json({ valid: false, reason: 'revoked' });
      if (expired && status === 'pending') {
        await base44.asServiceRole.entities.Invitation.update(String(inv.id), {
          status: 'expired',
        }).catch(() => {});
        return Response.json({ valid: false, reason: 'expired' });
      }

      return Response.json({
        valid: true,
        invite: {
          invite_kind: String(inv.invite_kind || 'program'),
          invitee_name: String(inv.invitee_name || ''),
          invitee_email: String(inv.invitee_email || ''),
          invited_roles: Array.isArray(inv.invited_roles) ? inv.invited_roles : [],
          suggested_sports: Array.isArray(inv.suggested_sports) ? inv.suggested_sports : [],
          personal_note: String(inv.personal_note || ''),
          player_id: String(inv.player_id || ''),
          claim_relationship: String(inv.claim_relationship || ''),
          status,
        },
      });
    }

    // ── validate_claim ─────────────────────────────────────────────────────
    if (action === 'validate_claim') {
      const token = cleanStr(body.token || body.claim, 120);
      if (!token) return Response.json({ valid: false, reason: 'missing' });

      const inv = await loadInviteByToken(base44, token);
      if (!inv) return Response.json({ valid: false, reason: 'not_found' });

      const inviteKind = String(inv.invite_kind || 'program').toLowerCase();
      if (inviteKind !== 'claim') {
        return Response.json({ valid: false, reason: 'not_claim' });
      }

      const status = String(inv.status || 'pending');
      const expired = inviteExpired(inv);
      if (status === 'revoked') return Response.json({ valid: false, reason: 'revoked' });
      if (status === 'accepted') return Response.json({ valid: false, reason: 'accepted' });
      if (expired && status === 'pending') {
        await base44.asServiceRole.entities.Invitation.update(String(inv.id), {
          status: 'expired',
        }).catch(() => {});
        return Response.json({ valid: false, reason: 'expired' });
      }

      const player = await safePlayerPreview(base44, String(inv.player_id || ''));
      if (!player) return Response.json({ valid: false, reason: 'player_missing' });

      return Response.json({
        valid: true,
        invite: {
          invitee_name: String(inv.invitee_name || ''),
          invitee_email: String(inv.invitee_email || ''),
          claim_relationship: String(inv.claim_relationship || 'parent'),
          personal_note: String(inv.personal_note || ''),
          invited_roles: Array.isArray(inv.invited_roles) ? inv.invited_roles : [],
        },
        player,
      });
    }

    // ── complete_claim (authenticated, auto-approve) ───────────────────────
    if (action === 'complete_claim') {
      const user = await base44.auth
        .me()
        .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!user) return Response.json({ error: 'Sign in to claim your account.' }, { status: 401 });

      const token = cleanStr(body.token || body.claim, 120);
      if (!token) return Response.json({ error: 'Missing claim token.' }, { status: 400 });

      const inv = await loadInviteByToken(base44, token);
      if (!inv) return Response.json({ error: 'Claim invite not found.' }, { status: 404 });
      if (String(inv.invite_kind || '').toLowerCase() !== 'claim') {
        return Response.json({ error: 'This link is not a Claim Account invite.' }, { status: 400 });
      }

      const status = String(inv.status || 'pending');
      if (status === 'revoked' || status === 'expired') {
        return Response.json({ error: 'This claim invite is no longer active.' }, { status: 400 });
      }
      if (inviteExpired(inv) && status === 'pending') {
        await base44.asServiceRole.entities.Invitation.update(String(inv.id), { status: 'expired' });
        return Response.json({ error: 'This claim invite has expired.' }, { status: 400 });
      }

      const inviteEmail = String(inv.invitee_email || '').trim().toLowerCase();
      const userEmail = String(user.email || '').trim().toLowerCase();
      if (inviteEmail && userEmail && inviteEmail !== userEmail) {
        return Response.json(
          {
            error: `Please sign in with ${inviteEmail} to claim this profile.`,
          },
          { status: 403 }
        );
      }

      const playerId = String(inv.player_id || '');
      const player = await safePlayerPreview(base44, playerId);
      if (!player) return Response.json({ error: 'Linked player profile was not found.' }, { status: 404 });

      const claimRelationship = String(inv.claim_relationship || 'parent').toLowerCase();
      const roleToAdd =
        claimRelationship === 'self' || claimRelationship === 'player'
          ? 'player'
          : claimRelationship === 'coach'
            ? 'coach'
            : 'parent';
      const accessLevel = roleToAdd === 'coach' ? 'coach' : roleToAdd === 'player' ? 'player' : 'parent';

      const fullPlayers = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      const fullPlayer = fullPlayers[0];
      if (fullPlayer?.id) {
        await base44.asServiceRole.entities.Player.update(String(fullPlayer.id), {
          owner_emails: combineOwnerEmails(fullPlayer.owner_emails, userEmail),
        });
      }

      await upsertPermission(base44, userEmail, roleToAdd, String(fullPlayer?.team || ''));

      await base44.asServiceRole.entities.User.update(String(user.id), {
        access_status: 'approved',
        access_level: accessLevel,
        full_name: user.full_name || inv.invitee_name || user.email,
        ...(fullPlayer?.team
          ? {
              linked_teams: [
                ...new Set([
                  ...(Array.isArray(user.linked_teams) ? (user.linked_teams as string[]) : []),
                  String(fullPlayer.team),
                ]),
              ],
            }
          : {}),
      });

      // Record approved PlayerClaim for audit trail (reuse existing entity)
      await base44.asServiceRole.entities.PlayerClaim.create({
        player: playerId,
        player_name: player.name,
        claimant_name: String(user.full_name || inv.invitee_name || userEmail),
        claimant_email: userEmail,
        relationship:
          claimRelationship === 'self'
            ? 'self'
            : claimRelationship === 'guardian'
              ? 'guardian'
              : claimRelationship === 'family'
                ? 'family'
                : claimRelationship === 'coach'
                  ? 'coach'
                  : 'parent',
        message: 'Auto-approved via Claim Account invite',
        status: 'approved',
        review_note: 'Zero-friction claim invite — no second admin approval',
      }).catch(() => {});

      if (status === 'pending') {
        await base44.asServiceRole.entities.Invitation.update(String(inv.id), {
          status: 'accepted',
        }).catch(() => {});
      }

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: userEmail,
        actor_name: String(user.full_name || userEmail),
        action: 'Claim Account Completed',
        player_id: playerId,
        player_name: player.name,
        notes: `Auto-approved claim for ${userEmail} (${claimRelationship}). Linked owner_emails + UserPermission.`,
      }).catch(() => {});

      return Response.json({ ok: true, player, access_status: 'approved' });
    }

    // ── search_follow (public typeahead for join request) ──────────────────
    if (action === 'search_follow') {
      const q = norm(body.query);
      if (q.length < 2) return Response.json({ results: [] });

      const [playersRaw, teamsRaw, sportsRaw] = await Promise.all([
        base44.asServiceRole.entities.Player.list('name', 400),
        base44.asServiceRole.entities.Team.list('name', 200),
        base44.asServiceRole.entities.Sport.list('sort_order', 50),
      ]);

      const players = rows(playersRaw) as Array<Record<string, unknown>>;
      const teams = rows(teamsRaw) as Array<Record<string, unknown>>;
      const sports = rows(sportsRaw) as Array<Record<string, unknown>>;
      const sportName = (id: unknown) =>
        String(sports.find((s) => String(s.id) === String(id))?.name || '');
      const teamLabel = (id: unknown) => {
        const team = teams.find((t) => String(t.id) === String(id));
        if (!team) return '';
        return [team.age_group, team.name].filter(Boolean).join(' · ');
      };

      const results: Array<Record<string, unknown>> = [];

      for (const p of players) {
        if (results.length >= 12) break;
        // Honor public profile visibility on the face-first join finder
        if (p.allow_profile_visibility === false) continue;
        const name = String(p.name || '');
        const grad = String(p.graduation_year || '');
        const sport =
          sportName(p.sport) ||
          (Array.isArray(p.sports_interested) ? (p.sports_interested as string[]).join(' ') : '');
        const team = teamLabel(p.team);
        const hay = norm(`${name} ${grad} ${sport} ${team} ${p.preferred_name || ''}`);
        if (!hay.includes(q) && !q.split(' ').every((part) => hay.includes(part))) continue;
        results.push({
          type: 'player',
          id: String(p.id),
          label: name,
          photo: String(p.profile_photo || p.photo || p.card_photo || ''),
          sport_label: sport,
          team_label: team,
          graduation_year: grad,
          meta: [sport, team, grad ? `Class of ${grad}` : ''].filter(Boolean).join(' · '),
        });
      }

      for (const t of teams) {
        if (results.length >= 16) break;
        const label = [t.age_group, t.name].filter(Boolean).join(' · ');
        const sport = sportName(t.sport);
        const hay = norm(`${label} ${t.season || ''} ${sport} eagles nextec big walnut`);
        if (!hay.includes(q) && !q.split(' ').every((part) => hay.includes(part))) continue;
        results.push({
          type: 'team',
          id: String(t.id),
          label,
          sport_id: String(t.sport || ''),
          sport_label: sport,
          meta: [sport, t.season].filter(Boolean).join(' · '),
        });
      }

      for (const s of sports) {
        if (results.length >= 20) break;
        const name = String(s.name || '');
        if (!name) continue;
        const hay = norm(`${name} big walnut`);
        if (!hay.includes(q) && !q.split(' ').every((part) => hay.includes(part))) continue;
        results.push({
          type: 'sport',
          id: String(s.id),
          label: name,
          meta: 'Program-wide · all teams',
        });
      }

      return Response.json({ results });
    }

    // ── submit_join_request (public, no login required) ────────────────────
    if (action === 'submit_join_request') {
      const name = cleanStr(body.name, 120);
      const email = cleanStr(body.email, 160).toLowerCase();
      const phone = cleanStr(body.phone, 40);
      const communityRole = COMMUNITY_ROLES.has(String(body.community_role || ''))
        ? String(body.community_role)
        : 'parent_guardian';
      const relationship = RELATIONSHIPS.has(String(body.relationship || ''))
        ? String(body.relationship)
        : 'parent';
      const followQuery = cleanStr(body.follow_query, 200);
      const followLabel = cleanStr(body.follow_label || followQuery, 200);
      const followPlayerId = cleanStr(body.follow_player_id, 80);
      const followTeamId = cleanStr(body.follow_team_id, 80);
      const followSportId = cleanStr(body.follow_sport_id, 80);
      const message = cleanStr(body.message, 1000);

      if (!name || !isEmail(email)) {
        return Response.json({ error: 'Name and a valid email are required.' }, { status: 400 });
      }
      if (!followLabel && !followQuery && !followPlayerId && !followTeamId && !followSportId) {
        return Response.json(
          { error: 'Tell us who you are hoping to follow (player, team, sport, or a short note).' },
          { status: 400 }
        );
      }

      const requestedLevel = COMMUNITY_TO_LEVEL[communityRole] || 'parent';

      const created = (await base44.asServiceRole.entities.MembershipRequest.create({
        name,
        email,
        phone,
        community_role: communityRole,
        relationship,
        follow_label: followLabel || followQuery,
        follow_query: followQuery || followLabel,
        follow_player_id: followPlayerId,
        follow_team_id: followTeamId,
        follow_sport_id: followSportId,
        requested_level: requestedLevel,
        players: followPlayerId || followLabel || followQuery,
        team: followTeamId,
        message,
        status: 'pending',
      })) as Record<string, unknown>;

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: email,
        actor_name: name,
        action: 'Join Request Submitted',
        player_id: followPlayerId,
        player_name: followLabel || followQuery,
        notes: `${communityRole} / ${relationship} requested access. Following: ${followLabel || followQuery}.`,
      }).catch(() => {});

      return Response.json({ ok: true, id: created.id || '' });
    }

    // ── approve_join_request ───────────────────────────────────────────────
    if (action === 'approve_join_request') {
      const user = await base44.auth
        .me()
        .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!(await canManageOnboarding(base44, user))) {
        return Response.json({ error: 'Only admins and coaches can approve join requests.' }, { status: 403 });
      }

      const requestId = cleanStr(body.request_id, 80);
      if (!requestId) return Response.json({ error: 'request_id is required.' }, { status: 400 });

      const found = rows(
        await base44.asServiceRole.entities.MembershipRequest.filter({ id: requestId })
      ) as Array<Record<string, unknown>>;
      const request = found[0];
      if (!request) return Response.json({ error: 'Join request not found.' }, { status: 404 });

      const email = String(request.email || '').toLowerCase();
      const submittedRole = String(request.community_role || 'parent_guardian');
      const accessLevel = String(
        body.access_level ||
          request.requested_level ||
          COMMUNITY_TO_LEVEL[submittedRole] ||
          'parent'
      );
      // Keep the request card in sync with the role the coach actually granted.
      const communityRole = COMMUNITY_ROLES.has(LEVEL_TO_COMMUNITY[accessLevel] || '')
        ? LEVEL_TO_COMMUNITY[accessLevel]
        : COMMUNITY_ROLES.has(submittedRole)
          ? submittedRole
          : 'parent_guardian';
      const teamId = String(request.follow_team_id || request.team || '');
      const playerId = String(request.follow_player_id || '');
      const sportId = String(request.follow_sport_id || '');

      const linked = await applyJoinFollowLinks(base44, {
        email,
        communityRole,
        accessLevel,
        playerId,
        teamId,
        sportId,
      });

      await base44.asServiceRole.entities.MembershipRequest.update(String(request.id), {
        status: 'approved',
        reviewed_by_email: String(user?.email || '').toLowerCase(),
        reviewed_at: new Date().toISOString(),
        review_notes: cleanStr(body.notes, 500),
        requested_level: accessLevel,
        community_role: communityRole,
      });

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: String(user?.email || '').toLowerCase(),
        actor_name: String(user?.full_name || user?.email || 'Admin'),
        action: 'Join Request Approved',
        player_id: playerId,
        player_name: String(request.follow_label || request.players || request.name || ''),
        notes: linked.existingUser
          ? `Approved ${email} as ${accessLevel}. Linked teams: ${linked.teamIds.join(', ') || 'none'}. Account unlocked.`
          : `Approved ${email} as ${accessLevel}. Linked teams: ${linked.teamIds.join(', ') || 'none'}. Unlocks on register.`,
      }).catch(() => {});

      return Response.json({
        ok: true,
        email,
        name: String(request.name || ''),
        access_level: accessLevel,
        account_exists: Boolean(linked.existingUser),
        linked_teams: linked.teamIds,
      });
    }

    // ── update_approved_join_access ────────────────────────────────────────
    // Fix a wrong grant on an already-approved row (e.g. Fan → Player) without
    // touching the database by hand. Unions roles; never downgrades admin/coach.
    if (action === 'update_approved_join_access') {
      const user = await base44.auth
        .me()
        .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!(await canManageOnboarding(base44, user))) {
        return Response.json({ error: 'Only admins and coaches can edit approved access.' }, { status: 403 });
      }

      const requestId = cleanStr(body.request_id, 80);
      if (!requestId) return Response.json({ error: 'request_id is required.' }, { status: 400 });

      const found = rows(
        await base44.asServiceRole.entities.MembershipRequest.filter({ id: requestId })
      ) as Array<Record<string, unknown>>;
      const request = found[0];
      if (!request) return Response.json({ error: 'Join request not found.' }, { status: 404 });
      if (String(request.status || '') !== 'approved') {
        return Response.json({ error: 'Only approved requests can be re-linked this way.' }, { status: 400 });
      }

      const email = String(request.email || '').toLowerCase();
      const accessLevel = String(body.access_level || request.requested_level || 'parent');
      const communityRole = COMMUNITY_ROLES.has(LEVEL_TO_COMMUNITY[accessLevel] || '')
        ? LEVEL_TO_COMMUNITY[accessLevel]
        : String(request.community_role || 'parent_guardian');
      const teamId = String(body.follow_team_id || request.follow_team_id || request.team || '');
      const playerId = String(body.follow_player_id || request.follow_player_id || '');
      const sportId = String(body.follow_sport_id || request.follow_sport_id || '');

      const linked = await applyJoinFollowLinks(base44, {
        email,
        communityRole,
        accessLevel,
        playerId,
        teamId,
        sportId,
      });

      await base44.asServiceRole.entities.MembershipRequest.update(String(request.id), {
        requested_level: accessLevel,
        community_role: communityRole,
        follow_player_id: playerId || request.follow_player_id || '',
        follow_team_id: teamId || request.follow_team_id || '',
        reviewed_by_email: String(user?.email || '').toLowerCase(),
        reviewed_at: new Date().toISOString(),
        review_notes: cleanStr(body.notes, 500) || `Role updated to ${accessLevel}`,
      });

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: String(user?.email || '').toLowerCase(),
        actor_name: String(user?.full_name || user?.email || 'Admin'),
        action: 'Join Access Updated',
        player_id: playerId,
        player_name: String(request.follow_label || request.players || request.name || ''),
        notes: `Updated ${email} to ${accessLevel}. Linked teams: ${linked.teamIds.join(', ') || 'none'}.`,
      }).catch(() => {});

      return Response.json({
        ok: true,
        email,
        access_level: accessLevel,
        account_exists: Boolean(linked.existingUser),
        linked_teams: linked.teamIds,
      });
    }

    // ── apply_approved_membership (authenticated) ──────────────────────────
    // Grandma/fan path: coach approved MembershipRequest before User existed.
    // Call on login/register so pending users pick up that pre-approval.
    if (action === 'apply_approved_membership') {
      const user = await base44.auth
        .me()
        .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!user) {
        return Response.json({ error: 'Sign in to apply an approved join request.' }, { status: 401 });
      }

      const email = String(user.email || '').trim().toLowerCase();
      if (!email) {
        return Response.json({ ok: true, applied: false, reason: 'no_email' });
      }

      if (user.role === 'admin' || String(user.access_status || '') === 'approved') {
        return Response.json({
          ok: true,
          applied: false,
          access_status: 'approved',
          reason: 'already_approved',
        });
      }

      const found = rows(
        await base44.asServiceRole.entities.MembershipRequest.filter({
          email,
          status: 'approved',
        })
      ) as Array<Record<string, unknown>>;

      // Prefer the newest approved request for this email
      const sorted = [...found].sort((a, b) => {
        const ta = new Date(String(a.reviewed_at || a.updated_date || a.created_date || 0)).getTime();
        const tb = new Date(String(b.reviewed_at || b.updated_date || b.created_date || 0)).getTime();
        return tb - ta;
      });
      const request = sorted[0];
      if (!request) {
        return Response.json({
          ok: true,
          applied: false,
          access_status: String(user.access_status || 'pending'),
          reason: 'no_approved_request',
        });
      }

      const communityRole = String(request.community_role || 'parent_guardian');
      const accessLevel =
        String(request.requested_level || COMMUNITY_TO_LEVEL[communityRole] || 'parent');
      const teamId = String(request.follow_team_id || request.team || '');
      const playerId = String(request.follow_player_id || '');
      const sportId = String(request.follow_sport_id || '');

      const linked = await applyJoinFollowLinks(base44, {
        email,
        communityRole,
        accessLevel,
        playerId,
        teamId,
        sportId,
      });

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: email,
        actor_name: String(user.full_name || email),
        action: 'Approved Join Request Applied',
        player_id: playerId,
        player_name: String(request.follow_label || request.players || request.name || ''),
        notes: `Pre-approved MembershipRequest unlocked ${email} as ${accessLevel}. Teams: ${linked.teamIds.join(', ') || 'none'}.`,
      }).catch(() => {});

      return Response.json({
        ok: true,
        applied: true,
        access_status: 'approved',
        access_level: accessLevel,
        request_id: String(request.id || ''),
        linked_teams: linked.teamIds,
      });
    }

    // ── deny_join_request ──────────────────────────────────────────────────
    if (action === 'deny_join_request') {
      const user = await base44.auth
        .me()
        .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
      if (!(await canManageOnboarding(base44, user))) {
        return Response.json({ error: 'Only admins and coaches can deny join requests.' }, { status: 403 });
      }

      const requestId = cleanStr(body.request_id, 80);
      if (!requestId) return Response.json({ error: 'request_id is required.' }, { status: 400 });

      const found = rows(
        await base44.asServiceRole.entities.MembershipRequest.filter({ id: requestId })
      ) as Array<Record<string, unknown>>;
      const request = found[0];
      if (!request) return Response.json({ error: 'Join request not found.' }, { status: 404 });

      const email = String(request.email || '').toLowerCase();
      const users = rows(
        await base44.asServiceRole.entities.User.filter({ email })
      ) as Array<Record<string, unknown>>;
      if (users[0]?.id) {
        await base44.asServiceRole.entities.User.update(String(users[0].id), {
          access_status: 'denied',
        }).catch(() => {});
      }

      await base44.asServiceRole.entities.MembershipRequest.update(String(request.id), {
        status: 'denied',
        reviewed_by_email: String(user?.email || '').toLowerCase(),
        reviewed_at: new Date().toISOString(),
        review_notes: cleanStr(body.notes, 500),
      });

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: String(user?.email || '').toLowerCase(),
        actor_name: String(user?.full_name || user?.email || 'Admin'),
        action: 'Join Request Denied',
        player_id: String(request.follow_player_id || ''),
        player_name: String(request.follow_label || request.name || ''),
        notes: `Denied join request from ${email}.`,
      }).catch(() => {});

      return Response.json({ ok: true });
    }

    // ── submit (legacy RegistrationSubmission wizard) ──────────────────────
    if (action === 'submit') {
      const submissionType = ALLOWED_TYPES.has(String(body.submission_type || '').toLowerCase())
        ? String(body.submission_type).toLowerCase()
        : 'player';

      const firstName = cleanStr(body.first_name, 80);
      const lastName = cleanStr(body.last_name, 80);

      if (!firstName || !lastName) {
        return Response.json({ error: 'First name and last name are required.' }, { status: 400 });
      }

      const isAthleteFamily = submissionType === 'player' || submissionType === 'parent';
      const parent1Name = cleanStr(body.parent1_name, 120);
      const parent1Email = cleanStr(body.parent1_email, 160).toLowerCase();
      const parent1Phone = cleanStr(body.parent1_phone, 40);
      const playerEmail = cleanStr(body.player_email, 160).toLowerCase();

      if (isAthleteFamily && (!parent1Name || !parent1Email)) {
        return Response.json(
          { error: 'Parent / Guardian #1 name and email are required for athlete registrations.' },
          { status: 400 }
        );
      }

      if (!isAthleteFamily && !playerEmail && !parent1Email) {
        return Response.json(
          { error: 'A contact email address is required.' },
          { status: 400 }
        );
      }

      const throwingHand = ALLOWED_THROW.has(String(body.throwing_hand || ''))
        ? String(body.throwing_hand || '')
        : '';
      const battingHand = ALLOWED_BAT.has(String(body.batting_hand || ''))
        ? String(body.batting_hand || '')
        : '';

      const invitationToken = cleanStr(body.invitation_token, 120);

      // Strictly allowlisted payload — never collects jersey number, team assignment, Varsity/JV, awards, or captain status
      const payload = {
        invitation_token: invitationToken,
        submission_type: submissionType,
        status: 'pending',
        first_name: firstName,
        last_name: lastName,
        preferred_name: cleanStr(body.preferred_name, 80),
        date_of_birth: cleanStr(body.date_of_birth, 30),
        current_school: cleanStr(body.current_school, 120),
        grade_level: cleanStr(body.grade_level, 40),
        graduation_year: cleanStr(body.graduation_year, 10),
        height: cleanStr(body.height, 30),
        weight: cleanStr(body.weight, 30),
        sports_interested: cleanArr(body.sports_interested, 4),
        throwing_hand: throwingHand,
        batting_hand: battingHand,
        preferred_baseball_positions: cleanArr(body.preferred_baseball_positions, 12),
        preferred_basketball_positions: cleanArr(body.preferred_basketball_positions, 8),
        parent1_name: parent1Name,
        parent1_email: parent1Email,
        parent1_phone: parent1Phone,
        parent2_name: cleanStr(body.parent2_name, 120),
        parent2_email: cleanStr(body.parent2_email, 160).toLowerCase(),
        parent2_phone: cleanStr(body.parent2_phone, 40),
        player_email: playerEmail,
        player_phone: cleanStr(body.player_phone, 40),
        allow_photos: body.allow_photos !== false,
        allow_trading_cards: body.allow_trading_cards !== false,
        allow_profile_visibility: body.allow_profile_visibility !== false,
        background_notes: cleanStr(body.background_notes, 1000),
      };

      const created = (await base44.asServiceRole.entities.RegistrationSubmission.create(
        payload
      )) as Record<string, unknown>;

      if (invitationToken) {
        const invs = rows(
          await base44.asServiceRole.entities.Invitation.filter({ token: invitationToken })
        ) as Array<Record<string, unknown>>;
        if (invs[0]?.id && invs[0].status === 'pending') {
          await base44.asServiceRole.entities.Invitation.update(String(invs[0].id), {
            status: 'accepted',
          }).catch(() => {});
        }
      }

      const fullName = `${firstName} ${lastName}`.trim();
      const actorEmail = parent1Email || playerEmail || 'guest@bwball.club';
      const actorName = parent1Name || fullName;

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: actorEmail,
        actor_name: actorName,
        action: 'Player Registered',
        player_id: '',
        player_name: fullName,
        notes: `Submitted ${submissionType} onboarding form via /join${invitationToken ? ' (invited link)' : ''}. Pending coaching staff review.`,
      }).catch(() => {});

      return Response.json({ ok: true, id: created.id || '' });
    }

    // ── check_email_claim (smart auto-match on /join) ──────────────────────
    if (action === 'check_email_claim') {
      const playerId = cleanStr(body.player_id, 80);
      const email = cleanStr(body.email, 160).toLowerCase();
      if (!playerId || !isEmail(email)) {
        return Response.json({ match: false, reason: 'missing' });
      }

      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      const player = players[0];
      if (!player) return Response.json({ match: false, reason: 'player_missing' });

      const linked = new Set([
        ...String(player.owner_emails || '')
          .toLowerCase()
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ...String(player.guardian_emails || '')
          .toLowerCase()
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        String(player.parent1_email || '').toLowerCase(),
        String(player.parent2_email || '').toLowerCase(),
        String(player.player_email || '').toLowerCase(),
      ]);

      if (!linked.has(email)) {
        return Response.json({ match: false, reason: 'no_match' });
      }

      const preview = await safePlayerPreview(base44, playerId);
      return Response.json({
        match: true,
        player: preview,
        invitee_email: email,
      });
    }

    // ── mint_claim_for_match (create claim invite after email auto-match) ───
    if (action === 'mint_claim_for_match') {
      const playerId = cleanStr(body.player_id, 80);
      const email = cleanStr(body.email, 160).toLowerCase();
      const name = cleanStr(body.name, 120);
      const rawOrigin = cleanStr(body.origin || 'https://bwball.club', 200).replace(/\/+$/, '');

      if (!playerId || !isEmail(email)) {
        return Response.json({ error: 'Player and a valid email are required.' }, { status: 400 });
      }

      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<Record<string, unknown>>;
      const player = players[0];
      if (!player) return Response.json({ error: 'Player not found.' }, { status: 404 });

      const linked = new Set([
        ...String(player.owner_emails || '')
          .toLowerCase()
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ...String(player.guardian_emails || '')
          .toLowerCase()
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        String(player.parent1_email || '').toLowerCase(),
        String(player.parent2_email || '').toLowerCase(),
        String(player.player_email || '').toLowerCase(),
      ]);

      if (!linked.has(email)) {
        return Response.json(
          { error: 'That email is not pre-linked to this player profile.' },
          { status: 403 }
        );
      }

      const token = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const inviteeName = name || String(player.name || 'Family');

      await base44.asServiceRole.entities.Invitation.create({
        token,
        invite_kind: 'claim',
        player_id: playerId,
        claim_relationship: email === String(player.player_email || '').toLowerCase() ? 'self' : 'parent',
        invitee_name: inviteeName,
        invitee_email: email,
        invited_roles: ['parent'],
        suggested_sports: Array.isArray(player.sports_interested) ? player.sports_interested : [],
        personal_note: 'Auto-matched from your linked family email on /join.',
        status: 'pending',
        sent_via: 'email',
        invited_by_email: 'system@bwball.club',
        expires_at: expiresAt,
      });

      await base44.asServiceRole.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: email,
        actor_name: inviteeName,
        action: 'Smart Claim Minted',
        player_id: playerId,
        player_name: String(player.name || ''),
        notes: `Email ${email} matched pre-linked contacts; claim invite minted from /join.`,
      }).catch(() => {});

      return Response.json({
        ok: true,
        claim_token: token,
        claim_url: `${rawOrigin}/join?claim=${encodeURIComponent(token)}`,
      });
    }

    return Response.json({ error: 'Unknown onboarding action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
