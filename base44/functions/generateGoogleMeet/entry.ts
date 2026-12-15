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

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const tenantSlug = String(body.tenant_slug || 'bwball').trim().toLowerCase();
    const teamId = String(body.team_id || '').trim();
    const summary = String(body.title || 'BWBall Club Meeting').slice(0, 120);

    // Check permission: admin, coach/team_admin, or explicit UserPermission.can_generate_meet
    const isAdmin = user.role === 'admin' || user.access_level === 'org_admin';
    let allowed = isAdmin;

    if (!allowed) {
      const perms = rows(
        await base44.asServiceRole.entities.UserPermission.filter({
          tenant_slug: tenantSlug,
          user_email: String(user.email || '').toLowerCase(),
        })
      ) as Array<{
        roles?: string[];
        team_ids?: string[];
        can_generate_meet?: boolean;
        scope?: string;
      }>;

      allowed = perms.some((p) => {
        const roles = Array.isArray(p.roles) ? p.roles : [];
        const teams = Array.isArray(p.team_ids) && p.team_ids.length
          ? p.team_ids
          : p.scope ? [p.scope] : [];
        if (roles.includes('owner') || roles.includes('admin')) return true;
        const inScope = !teamId || teams.includes('program') || teams.includes(teamId);
        if (!inScope) return false;
        return Boolean(p.can_generate_meet || roles.includes('coach'));
      });
    }

    if (!allowed) {
      return Response.json({ error: 'You do not have permission to generate Google Meet links.' }, { status: 403 });
    }

    const token = await getGoogleAccessToken('https://www.googleapis.com/auth/calendar');
    const start = new Date(Date.now() + 60 * 60 * 1000);
    const end = new Date(start.getTime() + 30 * 60 * 1000);

    // 1. Insert temporary placeholder event with hangoutsMeet conferenceData
    const createRes = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: `[Temp Meet] ${summary}`,
          start: { dateTime: start.toISOString(), timeZone: 'America/New_York' },
          end: { dateTime: end.toISOString(), timeZone: 'America/New_York' },
          conferenceData: {
            createRequest: {
              requestId: crypto.randomUUID(),
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      }
    );

    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      const googleMessage =
        created?.error?.message ||
        (typeof created?.error === 'string' ? created.error : '') ||
        (Object.keys(created).length ? JSON.stringify(created) : '') ||
        `Google Calendar API returned HTTP ${createRes.status}`;
      return Response.json(
        {
          error: googleMessage,
          google_status: createRes.status,
          google_error: created?.error || created,
        },
        { status: 502 }
      );
    }

    const meeting_url =
      created.hangoutLink ||
      created?.conferenceData?.entryPoints?.find((ep: { entryPointType?: string }) => ep.entryPointType === 'video')?.uri ||
      '';

    // 2. Immediately delete the placeholder event so primary calendar stays clean
    if (created.id) {
      await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(created.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      ).catch(() => {});
    }

    if (!meeting_url) {
      return Response.json({ error: 'Google Calendar did not return a Meet link.' }, { status: 502 });
    }

    return Response.json({ meeting_url });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
