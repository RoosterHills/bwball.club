import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);
const cleanStr = (val: unknown, max = 200) => String(val ?? '').trim().slice(0, max);
const cleanArr = (val: unknown, maxItems = 20) =>
  Array.isArray(val)
    ? [...new Set(val.map((v) => cleanStr(v, 60)).filter(Boolean))].slice(0, maxItems)
    : [];

const ALLOWED_TYPES = new Set(['player', 'parent', 'coach', 'staff', 'alumni']);
const ALLOWED_THROW = new Set(['', 'Right', 'Left']);
const ALLOWED_BAT = new Set(['', 'Right', 'Left', 'Switch']);

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '').trim().toLowerCase();

    if (action === 'validate') {
      const token = cleanStr(body.token, 120);
      if (!token) return Response.json({ valid: false, reason: 'missing' });

      const found = rows(
        await base44.asServiceRole.entities.Invitation.filter({ token })
      ) as Array<Record<string, unknown>>;

      if (!found.length) {
        return Response.json({ valid: false, reason: 'not_found' });
      }

      const inv = found[0];
      const status = String(inv.status || 'pending');
      const expired =
        inv.expires_at && !Number.isNaN(new Date(String(inv.expires_at)).getTime())
          ? new Date(String(inv.expires_at)).getTime() < Date.now()
          : false;

      if (status === 'revoked') {
        return Response.json({ valid: false, reason: 'revoked' });
      }
      if (expired && status === 'pending') {
        await base44.asServiceRole.entities.Invitation.update(String(inv.id), {
          status: 'expired',
        }).catch(() => {});
        return Response.json({ valid: false, reason: 'expired' });
      }

      // Return only safe, non-sensitive invite metadata
      return Response.json({
        valid: true,
        invite: {
          invitee_name: String(inv.invitee_name || ''),
          invited_roles: Array.isArray(inv.invited_roles) ? inv.invited_roles : [],
          suggested_sports: Array.isArray(inv.suggested_sports) ? inv.suggested_sports : [],
          personal_note: String(inv.personal_note || ''),
          status,
        },
      });
    }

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

      // If submitted with a valid pending invitation token, mark invitation accepted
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

    return Response.json({ error: 'Unknown onboarding action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
