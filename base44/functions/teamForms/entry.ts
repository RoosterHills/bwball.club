import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const rows = (res: unknown) => (Array.isArray(res) ? res : (res as { items?: unknown[] })?.items ?? []);

const KINDS = new Set(['text', 'number', 'select', 'checkbox', 'yes_no', 'player_picker']);
const FORM_TYPES = new Set(['team_dues', 'event_fee', 'uniforms', 'general']);
const STATUSES = new Set(['draft', 'open', 'closed']);
const VISIBILITY = new Set(['team_members', 'public_link']);
const METHODS = new Set(['subpar_payment', 'external_url', 'cash_check_instructions']);

type PermRow = {
  roles?: string[];
  team_ids?: string[];
  scope?: string;
  base_role?: string;
};

const emailList = (val: unknown) =>
  String(val || '')
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

function normalizeRoles(user: Record<string, unknown>, perms: PermRow[]) {
  const out = new Set<string>();
  if (user.role === 'admin') out.add('admin');
  const userRoles = Array.isArray(user.roles) ? user.roles : [];
  userRoles.forEach((role) => {
    const key = String(role || '').trim().toLowerCase();
    if (key) out.add(key);
  });
  const level = String(user.access_level || '').toLowerCase();
  if (level === 'org_admin' || level === 'owner' || level === 'team_admin') out.add('admin');
  if (level === 'coach') out.add('coach');
  perms.forEach((perm) => {
    (Array.isArray(perm.roles) ? perm.roles : []).forEach((role) => {
      const key = String(role || '').trim().toLowerCase();
      if (key) out.add(key);
    });
    const base = String(perm.base_role || '').toLowerCase();
    if (base === 'org_admin' || base === 'team_admin' || base === 'owner') out.add('admin');
    if (base === 'coach') out.add('coach');
  });
  return out;
}

function normalizeTeamIds(user: Record<string, unknown>, perms: PermRow[]) {
  const out = new Set<string>();
  const linked = Array.isArray(user.linked_teams) ? user.linked_teams : [];
  linked.forEach((id) => {
    if (id) out.add(String(id));
  });
  perms.forEach((perm) => {
    const teams = Array.isArray(perm.team_ids) && perm.team_ids.length
      ? perm.team_ids
      : perm.scope
        ? [perm.scope]
        : [];
    teams.forEach((id) => {
      if (id) out.add(String(id));
    });
  });
  return out;
}

const isOrgPower = (roles: Set<string>) => roles.has('owner') || roles.has('admin');

const coachesTeam = (roles: Set<string>, teamIds: Set<string>, teamId: string) => {
  if (isOrgPower(roles)) return true;
  if (!roles.has('coach')) return false;
  if (teamIds.has('program')) return true;
  return Boolean(teamId) && teamIds.has(String(teamId));
};

const asArray = (value: unknown) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const cleanDate = (value: unknown) => {
  const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
};

const safeUrl = (value: unknown) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.toString();
  } catch {
    return '';
  }
};

const cleanFields = (value: unknown) =>
  asArray(value)
    .slice(0, 40)
    .map((raw, index) => {
      const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
      const kind = KINDS.has(String(row.field_type)) ? String(row.field_type) : 'text';
      const key = String(row.key || `q${index + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `q${index + 1}`;
      return {
        key,
        label: String(row.label || '').trim().slice(0, 200),
        field_type: kind,
        required: Boolean(row.required),
        options: String(row.options || '').slice(0, 500),
      };
    })
    .filter((field) => field.label);

const publicForm = (form: Record<string, unknown>, teamName = '') => ({
  id: String(form.id || ''),
  team_id: String(form.team_id || ''),
  team_name: teamName,
  sport: String(form.sport || ''),
  title: String(form.title || ''),
  description: String(form.description || ''),
  form_type: String(form.form_type || 'general'),
  status: String(form.status || 'draft'),
  due_date: cleanDate(form.due_date),
  visibility: String(form.visibility || 'team_members'),
  fields: cleanFields(form.fields),
  has_dues: Boolean(form.has_dues),
  amount_label: String(form.amount_label || ''),
  dues_note: String(form.dues_note || ''),
  payment_method: String(form.payment_method || 'subpar_payment'),
  payment_url: safeUrl(form.payment_url),
  payment_instructions: String(form.payment_instructions || ''),
});

const submissionShape = (row: Record<string, unknown>, includeContact: boolean) => ({
  id: String(row.id || ''),
  form_id: String(row.form_id || ''),
  team_id: String(row.team_id || ''),
  player_id: String(row.player_id || ''),
  player_name: String(row.player_name || ''),
  submitter_name: String(row.submitter_name || ''),
  submitter_email: includeContact ? String(row.submitter_email || '') : '',
  answers: String(row.answers || '{}'),
  payment_status: String(row.payment_status || 'not_required'),
  family_reported_paid: Boolean(row.family_reported_paid),
  family_reported_at: String(row.family_reported_at || ''),
  submitted_at: String(row.submitted_at || ''),
});

const playerEmails = (player: Record<string, unknown>) =>
  new Set([
    ...emailList(player.owner_emails),
    ...emailList(player.guardian_emails),
    ...emailList(player.parent1_email),
    ...emailList(player.parent2_email),
    ...emailList(player.player_email),
  ]);

async function loadContext(base44: ReturnType<typeof createClientFromRequest>, user: Record<string, unknown> | null) {
  const email = String(user?.email || '').toLowerCase();
  const perms = user
    ? (rows(
        await base44.asServiceRole.entities.UserPermission.filter({
          tenant_slug: 'bwball',
          user_email: email,
        }).catch(() => [])
      ) as PermRow[])
    : [];
  const roles = user ? normalizeRoles(user, perms) : new Set<string>();
  const teamIds = user ? normalizeTeamIds(user, perms) : new Set<string>();
  return { email, roles, teamIds, userId: String(user?.id || '') };
}

async function familyTeams(base44: ReturnType<typeof createClientFromRequest>, user: Record<string, unknown>, email: string) {
  const ids = new Set<string>();
  const linked = Array.isArray(user.linked_teams) ? user.linked_teams : [];
  linked.forEach((id) => {
    if (id && id !== 'program') ids.add(String(id));
  });
  const players = rows(
    await base44.asServiceRole.entities.Player.list('name', 800).catch(() => [])
  ) as Array<Record<string, unknown>>;
  const ownerships = rows(
    await base44.asServiceRole.entities.PlayerOwnership.filter({ owner_email: email }).catch(() => [])
  ) as Array<Record<string, unknown>>;
  const owned = new Set(
    ownerships
      .filter((row) => !row.status || row.status === 'approved')
      .map((row) => String(row.player || ''))
  );
  const mine = players.filter((player) => owned.has(String(player.id || '')) || playerEmails(player).has(email));
  mine.forEach((player) => {
    if (player.team) ids.add(String(player.team));
  });
  return { ids, athletes: mine };
}

async function writeAudit(
  base44: ReturnType<typeof createClientFromRequest>,
  user: Record<string, unknown>,
  action: string,
  notes: string,
  playerId = '',
  playerName = ''
) {
  await base44.asServiceRole.entities.ProgramAuditLog.create({
    timestamp: new Date().toISOString(),
    actor_email: String(user.email || '').toLowerCase(),
    actor_name: String(user.full_name || user.email || 'Member'),
    action,
    player_id: playerId,
    player_name: playerName,
    notes,
  }).catch(() => {});
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = (await base44.auth
      .me()
      .catch((e: { status?: number }) => (e?.status === 401 ? null : Promise.reject(e)))) as
      | Record<string, unknown>
      | null;
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '').trim().toLowerCase();
    const ctx = await loadContext(base44, user);
    const teams = rows(
      await base44.asServiceRole.entities.Team.list('sort_order', 200).catch(() => [])
    ) as Array<Record<string, unknown>>;
    const teamName = (id: string) => {
      const team = teams.find((item) => String(item.id) === String(id));
      return team ? [team.age_group, team.name].filter(Boolean).join(' ') : '';
    };
    const loadForm = async (id: string) => {
      if (!id) return null;
      return (await base44.asServiceRole.entities.TeamForm.get(id).catch(() => null)) as
        | Record<string, unknown>
        | null;
    };
    const allForms = async () =>
      rows(await base44.asServiceRole.entities.TeamForm.list('-created_date', 200).catch(() => [])) as Array<
        Record<string, unknown>
      >;
    const submissionsFor = async (formId: string) =>
      rows(
        await base44.asServiceRole.entities.TeamFormSubmission.filter({ form_id: formId }).catch(() => [])
      ) as Array<Record<string, unknown>>;

    if (action === 'list_for_hub') {
      const teamId = String(body.team_id || '').trim();
      const forms = (await allForms()).filter((form) => String(form.team_id) === teamId && form.status === 'open');
      const staff = user ? coachesTeam(ctx.roles, ctx.teamIds, teamId) : false;
      let familyIds = new Set<string>();
      if (user && !staff) {
        familyIds = (await familyTeams(base44, user, ctx.email)).ids;
      }
      const visible = forms.filter((form) => {
        if (staff) return true;
        if (form.visibility === 'public_link') return true;
        return familyIds.has(teamId);
      });
      return Response.json({
        ok: true,
        forms: visible.map((form) => publicForm(form, teamName(teamId))),
      });
    }

    if (action === 'list_needed') {
      if (!user) return Response.json({ error: 'Sign in to see team forms.' }, { status: 401 });
      const family = await familyTeams(base44, user, ctx.email);
      const forms = (await allForms()).filter(
        (form) => form.status === 'open' && family.ids.has(String(form.team_id || ''))
      );
      const mine = rows(
        await base44.asServiceRole.entities.TeamFormSubmission.filter({
          submitted_by_user_id: ctx.userId,
        }).catch(() => [])
      ) as Array<Record<string, unknown>>;
      const cards = forms
        .map((form) => {
          const submission = mine.find((row) => String(row.form_id) === String(form.id));
          const needsSubmit = !submission;
          const needsPay = Boolean(submission && form.has_dues && submission.payment_status === 'dues_pending');
          if (!needsSubmit && !needsPay) return null;
          return {
            ...publicForm(form, teamName(String(form.team_id || ''))),
            needs_submit: needsSubmit,
            needs_pay: needsPay,
            payment_status: submission ? String(submission.payment_status || '') : '',
          };
        })
        .filter(Boolean);
      return Response.json({ ok: true, forms: cards });
    }

    if (action === 'get_form') {
      const form = await loadForm(String(body.form_id || '').trim());
      if (!form?.id) return Response.json({ error: 'That form is not available.' }, { status: 404 });
      const teamId = String(form.team_id || '');
      const staff = user ? coachesTeam(ctx.roles, ctx.teamIds, teamId) : false;
      if (form.status === 'draft' && !staff) {
        return Response.json({ error: 'That form is not open yet.' }, { status: 404 });
      }
      let athletes: Array<{ id: string; name: string }> = [];
      let linked = false;
      if (user) {
        const family = await familyTeams(base44, user, ctx.email);
        linked = family.ids.has(teamId);
        athletes = family.athletes
          .filter((player) => String(player.team || '') === teamId)
          .map((player) => ({
            id: String(player.id || ''),
            name: String(player.name || ''),
          }));
      }
      if (!staff && form.visibility === 'team_members' && !linked) {
        return Response.json({ error: 'This form is for families on the team. Sign in with the email the club has on file.' }, { status: 403 });
      }
      let submission = null;
      if (user) {
        const mine = (await submissionsFor(String(form.id))).find(
          (row) => String(row.submitted_by_user_id) === ctx.userId
        );
        if (mine) submission = submissionShape(mine, true);
      }
      return Response.json({
        ok: true,
        form: publicForm(form, teamName(teamId)),
        submission,
        athletes,
        signed_in: Boolean(user),
      });
    }

    if (action === 'list_manage') {
      if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
      const teamFilter = String(body.team_id || '').trim();
      const forms = (await allForms()).filter((form) => {
        if (teamFilter && String(form.team_id) !== teamFilter) return false;
        return coachesTeam(ctx.roles, ctx.teamIds, String(form.team_id || ''));
      });
      const canTrack = teamFilter
        ? coachesTeam(ctx.roles, ctx.teamIds, teamFilter)
        : isOrgPower(ctx.roles) || ctx.roles.has('coach');
      return Response.json({
        ok: true,
        can_manage: isOrgPower(ctx.roles),
        can_track: canTrack,
        forms: forms.map((form) => ({
          ...publicForm(form, teamName(String(form.team_id || ''))),
          created_by: String(form.created_by || ''),
        })),
      });
    }

    if (action === 'save_form') {
      if (!user || !isOrgPower(ctx.roles)) {
        return Response.json({ error: 'Only an owner or admin can build a team form.' }, { status: 403 });
      }
      const incoming = (body.form || {}) as Record<string, unknown>;
      const teamId = String(incoming.team_id || '').trim();
      const team = teams.find((item) => String(item.id) === teamId);
      if (!team) return Response.json({ error: 'Pick a team first.' }, { status: 400 });
      const title = String(incoming.title || '').trim().slice(0, 160);
      if (!title) return Response.json({ error: 'Add a title families will recognize.' }, { status: 400 });
      const status = STATUSES.has(String(incoming.status)) ? String(incoming.status) : 'draft';
      const hasDues = Boolean(incoming.has_dues);
      const method = METHODS.has(String(incoming.payment_method))
        ? String(incoming.payment_method)
        : 'subpar_payment';
      const paymentUrl = safeUrl(incoming.payment_url);
      const instructions = String(incoming.payment_instructions || '').trim().slice(0, 2000);
      if (hasDues && status === 'open') {
        if (method !== 'cash_check_instructions' && !paymentUrl) {
          return Response.json({ error: 'Add the payment link before opening this form.' }, { status: 400 });
        }
        if (method === 'cash_check_instructions' && !instructions) {
          return Response.json({ error: 'Add the cash or check instructions before opening this form.' }, { status: 400 });
        }
      }
      const payload = {
        team_id: teamId,
        sport: String(team.sport || ''),
        title,
        description: String(incoming.description || '').trim().slice(0, 4000),
        form_type: FORM_TYPES.has(String(incoming.form_type)) ? String(incoming.form_type) : 'general',
        status,
        due_date: cleanDate(incoming.due_date),
        visibility: VISIBILITY.has(String(incoming.visibility)) ? String(incoming.visibility) : 'team_members',
        created_by: ctx.email,
        fields: cleanFields(incoming.fields),
        has_dues: hasDues,
        amount_label: String(incoming.amount_label || '').trim().slice(0, 120),
        dues_note: String(incoming.dues_note || '').trim().slice(0, 500),
        payment_method: method,
        payment_url: paymentUrl,
        payment_instructions: instructions,
      };
      const existingId = String(incoming.id || body.form_id || '').trim();
      let saved: Record<string, unknown>;
      if (existingId) {
        const existing = await loadForm(existingId);
        if (!existing?.id) return Response.json({ error: 'That form was not found.' }, { status: 404 });
        saved = (await base44.asServiceRole.entities.TeamForm.update(existingId, {
          ...payload,
          created_by: String(existing.created_by || ctx.email),
        })) as Record<string, unknown>;
        await writeAudit(base44, user, 'update_team_form', `Updated “${title}” for ${teamName(teamId)}.`);
      } else {
        saved = (await base44.asServiceRole.entities.TeamForm.create(payload)) as Record<string, unknown>;
        await writeAudit(base44, user, 'create_team_form', `Created “${title}” for ${teamName(teamId)}.`);
      }
      const savedId = String(saved?.id || existingId || '');
      return Response.json({
        ok: true,
        form: publicForm({ ...payload, ...(saved || {}), id: savedId }, teamName(teamId)),
      });
    }

    if (action === 'submit') {
      if (!user) return Response.json({ error: 'Sign in to submit this form.' }, { status: 401 });
      const form = await loadForm(String(body.form_id || '').trim());
      if (!form?.id || form.status !== 'open') {
        return Response.json({ error: 'This form is not open.' }, { status: 400 });
      }
      const teamId = String(form.team_id || '');
      const family = await familyTeams(base44, user, ctx.email);
      const staff = coachesTeam(ctx.roles, ctx.teamIds, teamId);
      if (form.visibility === 'team_members' && !family.ids.has(teamId) && !staff) {
        return Response.json({ error: 'This form is for families on the team.' }, { status: 403 });
      }
      const existing = (await submissionsFor(String(form.id))).find(
        (row) => String(row.submitted_by_user_id) === ctx.userId
      );
      if (existing?.id) {
        return Response.json({ ok: true, submission: submissionShape(existing, true), already: true });
      }
      const allowedPlayers = new Set(
        family.athletes.filter((player) => String(player.team || '') === teamId).map((player) => String(player.id))
      );
      const fields = cleanFields(form.fields);
      let incoming: Record<string, unknown> = {};
      if (typeof body.answers === 'string') {
        try {
          incoming = JSON.parse(body.answers);
        } catch {
          incoming = {};
        }
      } else if (body.answers && typeof body.answers === 'object') {
        incoming = body.answers as Record<string, unknown>;
      }
      const answers: Record<string, string> = {};
      for (const field of fields) {
        let value = String(incoming[field.key] ?? '').trim();
        if (field.field_type === 'checkbox') value = value === 'yes' || value === 'true' ? 'yes' : '';
        if (field.field_type === 'yes_no') value = value === 'yes' || value === 'no' ? value : '';
        if (field.field_type === 'number') value = value.replace(/[^0-9.-]/g, '').slice(0, 20);
        if (field.field_type === 'select') {
          const options = field.options.split(',').map((item) => item.trim()).filter(Boolean);
          if (options.length && value && !options.includes(value)) value = '';
        }
        if (field.field_type === 'player_picker' && value && !allowedPlayers.has(value)) value = '';
        value = value.slice(0, 2000);
        if (field.required && !value) {
          return Response.json({ error: `${field.label} is required.` }, { status: 400 });
        }
        answers[field.key] = value;
      }
      const picker = fields.find((field) => field.field_type === 'player_picker');
      const playerId = String((picker && answers[picker.key]) || body.player_id || '').trim();
      if (playerId && !allowedPlayers.has(playerId)) {
        return Response.json({ error: 'Pick an athlete linked to your account.' }, { status: 400 });
      }
      const player = family.athletes.find((item) => String(item.id) === playerId);
      const created = (await base44.asServiceRole.entities.TeamFormSubmission.create({
        form_id: String(form.id),
        team_id: teamId,
        player_id: playerId,
        player_name: String(player?.name || ''),
        submitted_by_user_id: ctx.userId,
        submitter_name: String(body.submitter_name || user.full_name || '').trim().slice(0, 120),
        submitter_email: ctx.email,
        answers: JSON.stringify(answers),
        payment_status: form.has_dues ? 'dues_pending' : 'not_required',
        family_reported_paid: false,
        family_reported_at: '',
        submitted_at: new Date().toISOString(),
      })) as Record<string, unknown>;
      await writeAudit(
        base44,
        user,
        'submit_team_form',
        `Submitted “${String(form.title || 'Team form')}” for ${teamName(teamId)}.`,
        playerId,
        String(player?.name || '')
      );
      return Response.json({ ok: true, submission: submissionShape(created, true) });
    }

    if (action === 'report_payment') {
      if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
      const row = (await base44.asServiceRole.entities.TeamFormSubmission.get(String(body.submission_id || '')).catch(
        () => null
      )) as Record<string, unknown> | null;
      if (!row?.id || String(row.submitted_by_user_id) !== ctx.userId) {
        return Response.json({ error: 'That response was not found.' }, { status: 404 });
      }
      if (row.payment_status === 'not_required') {
        return Response.json({ error: 'This form does not collect dues.' }, { status: 400 });
      }
      const updated = (await base44.asServiceRole.entities.TeamFormSubmission.update(String(row.id), {
        family_reported_paid: true,
        family_reported_at: new Date().toISOString(),
      })) as Record<string, unknown>;
      const form = await loadForm(String(row.form_id || ''));
      await writeAudit(
        base44,
        user,
        'report_team_payment',
        `Family reported payment sent for “${String(form?.title || 'Team form')}”. A coach still confirms it.`,
        String(row.player_id || ''),
        String(row.player_name || '')
      );
      return Response.json({ ok: true, submission: submissionShape({ ...row, ...updated }, true) });
    }

    if (action === 'list_submissions') {
      if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
      const form = await loadForm(String(body.form_id || '').trim());
      if (!form?.id) return Response.json({ error: 'That form was not found.' }, { status: 404 });
      if (!coachesTeam(ctx.roles, ctx.teamIds, String(form.team_id || ''))) {
        return Response.json({ error: 'Only this team’s coach, or an owner or admin, can see responses.' }, { status: 403 });
      }
      const list = await submissionsFor(String(form.id));
      list.sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')));
      return Response.json({
        ok: true,
        form: publicForm(form, teamName(String(form.team_id || ''))),
        submissions: list.map((row) => submissionShape(row, true)),
      });
    }

    if (action === 'mark_paid') {
      if (!user) return Response.json({ error: 'Sign in required.' }, { status: 401 });
      const row = (await base44.asServiceRole.entities.TeamFormSubmission.get(String(body.submission_id || '')).catch(
        () => null
      )) as Record<string, unknown> | null;
      if (!row?.id) return Response.json({ error: 'That response was not found.' }, { status: 404 });
      if (!coachesTeam(ctx.roles, ctx.teamIds, String(row.team_id || ''))) {
        return Response.json({ error: 'Only this team’s coach, or an owner or admin, can mark dues paid.' }, { status: 403 });
      }
      const updated = (await base44.asServiceRole.entities.TeamFormSubmission.update(String(row.id), {
        payment_status: 'dues_paid',
      })) as Record<string, unknown>;
      const form = await loadForm(String(row.form_id || ''));
      await writeAudit(
        base44,
        user,
        'mark_dues_paid',
        `Marked dues paid for ${String(row.submitter_name || 'a family')} on “${String(form?.title || 'Team form')}”.`,
        String(row.player_id || ''),
        String(row.player_name || '')
      );
      return Response.json({ ok: true, submission: submissionShape({ ...row, ...updated }, true) });
    }

    return Response.json({ error: 'Unknown form action.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
