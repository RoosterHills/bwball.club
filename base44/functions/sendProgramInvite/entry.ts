import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const b64url = (input: Uint8Array | string): string => {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const pemToArrayBuffer = (pem: string): ArrayBuffer => {
  const clean = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN [A-Z ]+-----/g, '')
    .replace(/-----END [A-Z ]+-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
};

async function getGoogleAccessToken(scope: string): Promise<string> {
  const clientEmail = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL') || '';
  const privateKey = Deno.env.get('GOOGLE_PRIVATE_KEY') || '';
  const subject = String(Deno.env.get('WORKSPACE_IMPERSONATE_EMAIL') || '').trim();

  if (!clientEmail || !privateKey) {
    throw new Error('Google Workspace service account secrets are not configured.');
  }
  if (!subject || !subject.includes('@')) {
    throw new Error('WORKSPACE_IMPERSONATE_EMAIL is not configured.');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({
      iss: clientEmail,
      sub: subject,
      scope,
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(signingInput))
  );
  const assertion = `${signingInput}.${b64url(sig)}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Failed to obtain Google Workspace token');
  }
  return data.access_token;
}

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);
const cleanHeader = (val: string) => String(val || '').replace(/[\r\n]+/g, ' ').trim();
const isEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
const escapeHtml = (val: string) =>
  String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ROLE_LABELS: Record<string, string> = {
  player: 'Player',
  parent: 'Parent / Guardian',
  coach: 'Coach',
  staff: 'Staff',
  alumni: 'Alumni',
};

const SPORT_LABELS: Record<string, string> = {
  baseball: 'Baseball',
  basketball: 'Basketball',
};

function buildSmsText(name: string, joinUrl: string, note: string, isClaim: boolean, playerName: string) {
  const first = name.trim().split(/\s+/)[0] || 'there';
  const notePart = note ? ` ${note.trim()}` : '';
  if (isClaim) {
    const who = playerName ? ` for ${playerName}` : '';
    return `Hi ${first}! Welcome to BWBall.club. Your player profile${who} has been created. Claim your free account here: ${joinUrl}${notePart}`;
  }
  return `Hi ${first}! You're invited to join BWBall.club (Big Walnut Baseball & Basketball) — 100% free, no cost to participate. Get schedules, photos, stats, trading cards & program history.${notePart} Create your free account here: ${joinUrl}`;
}

function buildHtmlEmail({
  inviteeName,
  roles,
  sports,
  personalNote,
  joinUrl,
  senderName,
  isClaim,
  playerName,
}: {
  inviteeName: string;
  roles: string[];
  sports: string[];
  personalNote: string;
  joinUrl: string;
  senderName: string;
  isClaim: boolean;
  playerName: string;
}) {
  const firstName = escapeHtml(inviteeName.trim().split(/\s+/)[0] || 'Friend');
  const roleLine = roles.length
    ? roles.map((r) => ROLE_LABELS[r] || r).join(', ')
    : 'Program Member';
  const sportLine = sports.length
    ? sports.map((s) => SPORT_LABELS[s] || s).join(' & ')
    : 'Baseball & Basketball';

  const noteBlock = personalNote
    ? `<div style="margin:20px 0;padding:14px 16px;background:#f8f5ec;border-left:4px solid #c59b27;color:#1b263b;font-size:14px;line-height:1.5;">
         <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#8a6a12;margin-bottom:4px;">Personal Note</div>
         ${escapeHtml(personalNote).replace(/\n/g, '<br/>')}
       </div>`
    : '';

  const headline = isClaim
    ? 'Welcome to BWBall.club — Claim Your Account'
    : "You're Invited to BWBall.club";
  const bodyLead = isClaim
    ? `Welcome to <strong>BWBall.club</strong>. Your player profile${playerName ? ` for <strong>${escapeHtml(playerName)}</strong>` : ''} has been created. Click below to claim your free account — no lengthy form, and no second admin approval.`
    : `You're invited to join <strong>BWBall.club</strong> as a <strong>${escapeHtml(roleLine)}</strong> (${escapeHtml(sportLine)}) — our community archive and program hub for Big Walnut athletes, families, coaches, and alumni.`;
  const ctaLabel = isClaim ? 'Claim Your Account' : 'View Program &amp; Create Free Account';
  const subjectTitle = isClaim ? 'Claim Your BWBall.club Account' : "You're Invited to BWBall.club";

  return {
    subject: `${subjectTitle} — Big Walnut Baseball & Basketball`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headline)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border:1px solid #e5e7eb;border-radius:6px;overflow:hidden;">
          <tr>
            <td style="background:#0f172a;padding:28px 24px;text-align:left;border-bottom:4px solid #c59b27;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#e5c158;">Big Walnut Baseball &amp; Basketball</div>
              <h1 style="margin:8px 0 0;font-size:26px;line-height:1.15;color:#ffffff;font-weight:800;">${escapeHtml(headline)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 24px;">
              <p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#111827;">Hi ${firstName},</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#374151;">
                ${bodyLead}
              </p>

              <div style="margin:18px 0;padding:12px 16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:4px;color:#065f46;font-size:14px;line-height:1.5;">
                <strong>100% Free — No Cost to Participate.</strong> BWBall.club is a community program archive built to keep Big Walnut athletes, families, coaches, and alumni connected.
              </div>

              ${noteBlock}

              <div style="margin:20px 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#6b7280;">What's Inside BWBall.club</div>
              <ul style="margin:0 0 22px;padding-left:20px;font-size:14px;line-height:1.7;color:#374151;">
                <li><strong>Schedules &amp; Calendars:</strong> Live practices, games, and one-tap phone calendar sync</li>
                <li><strong>Photo Galleries:</strong> Team and game-day moments organized by season</li>
                <li><strong>Player Trading Cards:</strong> Collectible print-ready cards celebrating every athlete</li>
                <li><strong>Season Stats, Awards &amp; Records:</strong> Career history preserved across seasons</li>
                <li><strong>Family Access &amp; Alumni Archive:</strong> Stay connected from youth seasons through graduation and beyond</li>
              </ul>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td align="center" style="border-radius:4px;background:#c59b27;">
                    <a href="${escapeHtml(joinUrl)}" target="_blank" style="display:inline-block;padding:14px 26px;font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0f172a;text-decoration:none;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#6b7280;">
                If the button doesn't open, copy and paste this link into your browser:<br/>
                <a href="${escapeHtml(joinUrl)}" style="color:#1d4ed8;word-break:break-all;">${escapeHtml(joinUrl)}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f9fafb;padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
              Sent via ${escapeHtml(senderName)} &middot; Big Walnut Baseball &amp; Basketball Program Archive
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // 1. Permission gate: Admin or Coach in bwball
    const isAdmin = user.role === 'admin' || user.access_level === 'org_admin';
    let allowed = isAdmin;

    if (!allowed) {
      const perms = rows(
        await base44.asServiceRole.entities.UserPermission.filter({
          tenant_slug: 'bwball',
          user_email: String(user.email || '').toLowerCase(),
        })
      ) as Array<{ roles?: string[]; can_send_emails?: boolean }>;

      allowed = perms.some((p) => {
        const roles = Array.isArray(p.roles) ? p.roles : [];
        return (
          roles.includes('owner') ||
          roles.includes('admin') ||
          roles.includes('coach') ||
          Boolean(p.can_send_emails)
        );
      });
    }

    if (!allowed) {
      return Response.json({ error: 'Only admins and coaches can send program invitations.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const resendId = String(body.resend_id || '').trim();
    const rawOrigin = String(body.origin || req.headers.get('origin') || 'https://bwball.club')
      .trim()
      .replace(/\/+$/, '');

    let invitation: Record<string, unknown> | null = null;

    if (resendId) {
      const found = rows(await base44.asServiceRole.entities.Invitation.filter({ id: resendId }));
      if (!found.length) {
        return Response.json({ error: 'Invitation record not found.' }, { status: 404 });
      }
      invitation = found[0] as Record<string, unknown>;
      const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      await base44.asServiceRole.entities.Invitation.update(String(invitation.id), {
        status: 'pending',
        expires_at: newExpiry,
      });
      invitation.status = 'pending';
      invitation.expires_at = newExpiry;
    } else {
      const inviteKind = String(body.invite_kind || 'program').toLowerCase() === 'claim' ? 'claim' : 'program';
      const inviteeName = String(body.invitee_name || '').trim();
      const inviteeEmail = String(body.invitee_email || '').trim().toLowerCase();
      const inviteePhone = String(body.invitee_phone || '').trim();
      const playerId = String(body.player_id || '').trim();
      const claimRelationship = String(body.claim_relationship || 'parent').trim().toLowerCase() || 'parent';
      const invitedRoles = Array.isArray(body.invited_roles)
        ? body.invited_roles.map((r: unknown) => String(r).toLowerCase()).filter(Boolean)
        : [];
      const suggestedSports = Array.isArray(body.suggested_sports)
        ? body.suggested_sports.map((s: unknown) => String(s).toLowerCase()).filter(Boolean)
        : [];
      const personalNote = String(body.personal_note || '').trim();
      const sentVia = ['email', 'sms', 'both'].includes(String(body.sent_via))
        ? String(body.sent_via)
        : inviteeEmail && inviteePhone
          ? 'both'
          : inviteeEmail
            ? 'email'
            : 'sms';

      if (!inviteeName) {
        return Response.json({ error: 'Invitee name is required.' }, { status: 400 });
      }
      if (inviteKind === 'claim' && !playerId) {
        return Response.json({ error: 'A player profile is required for Claim Account invites.' }, { status: 400 });
      }
      if ((sentVia === 'email' || sentVia === 'both') && !isEmail(inviteeEmail)) {
        return Response.json({ error: 'A valid invitee email is required to send via email.' }, { status: 400 });
      }

      if (inviteKind === 'claim') {
        const players = rows(
          await base44.asServiceRole.entities.Player.filter({ id: playerId })
        ) as Array<Record<string, unknown>>;
        if (!players.length) {
          return Response.json({ error: 'Player profile not found for this claim invite.' }, { status: 404 });
        }
      }

      const token = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      const defaultRoles =
        inviteKind === 'claim'
          ? claimRelationship === 'self' || claimRelationship === 'player'
            ? ['player']
            : claimRelationship === 'coach'
              ? ['coach']
              : ['parent']
          : ['player', 'parent'];

      invitation = (await base44.asServiceRole.entities.Invitation.create({
        token,
        invite_kind: inviteKind,
        player_id: playerId,
        claim_relationship: inviteKind === 'claim' ? claimRelationship : '',
        invitee_name: inviteeName,
        invitee_email: inviteeEmail,
        invitee_phone: inviteePhone,
        invited_roles: invitedRoles.length ? invitedRoles : defaultRoles,
        suggested_sports: suggestedSports.length ? suggestedSports : ['baseball', 'basketball'],
        personal_note: personalNote,
        status: 'pending',
        sent_via: sentVia,
        invited_by_email: String(user.email || '').toLowerCase(),
        expires_at: expiresAt,
      })) as Record<string, unknown>;
    }

    const token = String(invitation.token || '');
    const inviteKind = String(invitation.invite_kind || 'program').toLowerCase() === 'claim' ? 'claim' : 'program';
    const isClaim = inviteKind === 'claim';
    const inviteeName = String(invitation.invitee_name || '');
    const inviteeEmail = String(invitation.invitee_email || '').trim().toLowerCase();
    const invitedRoles = Array.isArray(invitation.invited_roles)
      ? (invitation.invited_roles as string[])
      : [];
    const suggestedSports = Array.isArray(invitation.suggested_sports)
      ? (invitation.suggested_sports as string[])
      : [];
    const personalNote = String(invitation.personal_note || '');
    const sentVia = String(invitation.sent_via || 'email');
    const playerId = String(invitation.player_id || '');

    let playerName = '';
    if (playerId) {
      const players = rows(
        await base44.asServiceRole.entities.Player.filter({ id: playerId })
      ) as Array<{ name?: string }>;
      playerName = String(players[0]?.name || '');
    }

    const joinUrl = isClaim
      ? `${rawOrigin}/join?claim=${encodeURIComponent(token)}`
      : `${rawOrigin}/join?token=${encodeURIComponent(token)}`;
    const smsText = buildSmsText(inviteeName, joinUrl, personalNote, isClaim, playerName);

    let emailSent = false;
    let emailError = '';

    if ((sentVia === 'email' || sentVia === 'both') && isEmail(inviteeEmail)) {
      try {
        const tenants = rows(
          await base44.asServiceRole.entities.Tenant.filter({ slug: 'bwball' })
        ) as Array<{ sender_name?: string; reply_to_tag?: string }>;
        const fromAddress = String(Deno.env.get('WORKSPACE_IMPERSONATE_EMAIL') || '').trim();
        if (!fromAddress || !fromAddress.includes('@')) {
          throw new Error('WORKSPACE_IMPERSONATE_EMAIL is not configured.');
        }
        const plusLocal = fromAddress.slice(0, fromAddress.indexOf('@'));
        const plusDomain = fromAddress.slice(fromAddress.indexOf('@') + 1);
        const defaultReply = `${plusLocal}+bwball@${plusDomain}`;

        const tenant = tenants[0] || {
          sender_name: 'BWBall Club',
          reply_to_tag: defaultReply,
        };

        const senderName = cleanHeader(tenant.sender_name || 'BWBall Club');
        const senderEmail = cleanHeader(String(user.email || ''));
        const replyToList = [
          cleanHeader(tenant.reply_to_tag || defaultReply),
          isEmail(senderEmail) ? senderEmail : '',
        ]
          .filter(Boolean)
          .filter((val, idx, arr) => arr.indexOf(val) === idx);

        const boundary = `bwball_${crypto.randomUUID().replace(/-/g, '')}`;
        const plainText = isClaim
          ? [
              `Hi ${inviteeName.trim().split(/\s+/)[0] || 'there'},`,
              '',
              `Welcome to BWBall.club. Your player profile${playerName ? ` for ${playerName}` : ''} has been created.`,
              'Click below to claim your free account — no lengthy form required.',
              '',
              personalNote ? `Personal Note: ${personalNote}\n` : '',
              `Claim your account: ${joinUrl}`,
              '',
              `-- ${senderName}`,
            ].join('\r\n')
          : [
              `Hi ${inviteeName.trim().split(/\s+/)[0] || 'there'},`,
              '',
              `You're invited to join BWBall.club (Big Walnut Baseball & Basketball).`,
              '100% Free — No Cost to Participate.',
              '',
              personalNote ? `Personal Note: ${personalNote}\n` : '',
              'Inside BWBall.club: Schedules & Calendars, Photo Galleries, Player Trading Cards, Season Stats, Awards & Records, Family Access, and our Alumni Archive.',
              '',
              `View the program & create your free account: ${joinUrl}`,
              '',
              `-- ${senderName}`,
            ].join('\r\n');

        const built = buildHtmlEmail({
          inviteeName,
          roles: invitedRoles,
          sports: suggestedSports,
          personalNote,
          joinUrl,
          senderName,
          isClaim,
          playerName,
        });

        const mimeLines = [
          `From: "${senderName}" <${fromAddress}>`,
          `To: ${inviteeEmail}`,
          `Reply-To: ${replyToList.join(', ')}`,
          `Subject: ${built.subject}`,
          'MIME-Version: 1.0',
          `Content-Type: multipart/alternative; boundary="${boundary}"`,
          '',
          `--${boundary}`,
          'Content-Type: text/plain; charset="UTF-8"',
          '',
          plainText,
          '',
          `--${boundary}`,
          'Content-Type: text/html; charset="UTF-8"',
          '',
          built.html,
          '',
          `--${boundary}--`,
        ];

        const raw = b64url(mimeLines.join('\r\n'));
        const accessToken = await getGoogleAccessToken('https://www.googleapis.com/auth/gmail.send');
        const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw }),
        });

        const sent = await gmailRes.json().catch(() => ({}));
        if (!gmailRes.ok) {
          emailError = sent?.error?.message || `Gmail API returned HTTP ${gmailRes.status}`;
        } else {
          emailSent = true;
        }
      } catch (err) {
        emailError = (err as Error).message || 'Could not send invitation email';
      }
    }

    // 2. Append-only ProgramAuditLog entry
    await base44.asServiceRole.entities.ProgramAuditLog.create({
      timestamp: new Date().toISOString(),
      actor_email: String(user.email || '').toLowerCase(),
      actor_name: String(user.full_name || user.email || 'Admin'),
      action: isClaim ? 'Claim Invite Sent' : 'Invitation Sent',
      player_id: playerId,
      player_name: playerName || inviteeName,
      notes: `${resendId ? 'Resent' : 'Sent'} ${isClaim ? 'claim' : 'program'} invitation via ${sentVia}${inviteeEmail ? ` to ${inviteeEmail}` : ''} (roles: ${invitedRoles.join(', ') || 'member'}).`,
    }).catch(() => {});

    return Response.json({
      ok: true,
      invitation,
      join_url: joinUrl,
      sms_text: smsText,
      email_sent: emailSent,
      email_error: emailError,
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
