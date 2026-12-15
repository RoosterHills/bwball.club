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

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const tenantSlug = String(body.tenant_slug || 'bwball').trim().toLowerCase();
    const teamId = String(body.team_id || '').trim();
    const subject = cleanHeader(body.subject || '');
    const messageBody = String(body.body || '').trim();
    const rawRecipients = Array.isArray(body.recipients) ? body.recipients : [];
    const recipients = [...new Set(rawRecipients.map((r: unknown) => String(r || '').trim().toLowerCase()).filter(isEmail))];

    if (!subject || !messageBody) {
      return Response.json({ error: 'Subject and message body are required.' }, { status: 400 });
    }
    if (!recipients.length) {
      return Response.json({ error: 'At least one valid recipient email is required.' }, { status: 400 });
    }

    // 1. Check UserPermission.can_send_emails (or admin role)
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
        can_send_emails?: boolean;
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
        return Boolean(p.can_send_emails || roles.includes('coach'));
      });
    }

    if (!allowed) {
      return Response.json({ error: 'You do not have permission to send branded emails.' }, { status: 403 });
    }

    // 2. Look up active Tenant branding
    const tenants = rows(
      await base44.asServiceRole.entities.Tenant.filter({ slug: tenantSlug })
    ) as Array<{ slug: string; sender_name: string; reply_to_tag: string; is_active?: boolean }>;

    const fromAddress = String(Deno.env.get('WORKSPACE_IMPERSONATE_EMAIL') || '').trim();
    if (!fromAddress || !fromAddress.includes('@')) {
      return Response.json(
        { error: 'WORKSPACE_IMPERSONATE_EMAIL is not configured.' },
        { status: 500 }
      );
    }

    const plusLocal = fromAddress.slice(0, fromAddress.indexOf('@'));
    const plusDomain = fromAddress.slice(fromAddress.indexOf('@') + 1);
    const defaultReply = `${plusLocal}+bwball@${plusDomain}`;

    const tenant = tenants[0] || {
      slug: 'bwball',
      sender_name: 'BWBall Club',
      reply_to_tag: defaultReply,
      is_active: true,
    };

    if (tenant.is_active === false) {
      return Response.json({ error: `Tenant "${tenantSlug}" is currently inactive.` }, { status: 403 });
    }
    const senderEmail = cleanHeader(String(user.email || ''));
    const replyToList = [cleanHeader(tenant.reply_to_tag), isEmail(senderEmail) ? senderEmail : '']
      .filter(Boolean)
      .filter((val, idx, arr) => arr.indexOf(val) === idx);

    // 3. Build RFC 2822 MIME message with Bcc recipients & dual Reply-To
    const mimeLines = [
      `From: "${cleanHeader(tenant.sender_name)}" <${fromAddress}>`,
      `To: "${cleanHeader(tenant.sender_name)}" <${fromAddress}>`,
      `Bcc: ${recipients.join(', ')}`,
      `Reply-To: ${replyToList.join(', ')}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      messageBody,
      '',
      `--`,
      `Sent via ${tenant.sender_name} (Reply goes directly to ${senderEmail || tenant.reply_to_tag})`,
    ];

    const raw = b64url(mimeLines.join('\r\n'));
    const token = await getGoogleAccessToken('https://www.googleapis.com/auth/gmail.send');

    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    const sent = await gmailRes.json().catch(() => ({}));
    if (!gmailRes.ok) {
      return Response.json(
        { error: sent?.error?.message || 'Gmail API failed to send email' },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      message_id: sent.id || '',
      recipient_count: recipients.length,
      sender_name: tenant.sender_name,
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
