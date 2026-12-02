import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Administrators correct the unavoidable errors in imported data — a roster
// mistake, a bad GameChanger line, a duplicate row, a row that landed on the wrong
// athlete. The imported value is never destroyed: the row keeps its `raw` export,
// every change is appended to `corrected_fields`, and a StatCorrection record is
// written so the club can see who changed what, when, and why.

const ACTIONS = ['correct', 'remove', 'move', 'merge'];

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const norm = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();

// A row stores either structured fields (an import) or a plain "AVG: .342" text.
const readEntries = (stat) => {
  const fields = parseJson(stat?.fields, null);
  if (Array.isArray(fields) && fields.length) {
    return {
      kind: 'fields',
      entries: fields.map((field) => ({
        key: field.key || norm(field.label),
        label: field.label || field.key || '',
        value: String(field.value ?? ''),
        category: field.category || '',
        source: field.source || '',
      })),
    };
  }

  const entries = String(stat?.metrics || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(':');
      if (at === -1) return { key: norm(line), label: line, value: '' };
      const label = line.slice(0, at).trim();
      return { key: norm(label), label, value: line.slice(at + 1).trim() };
    });

  return { kind: 'metrics', entries };
};

const metricsText = (entries) =>
  entries.map((entry) => `${entry.label}: ${entry.value}`).join('\n');

// Both representations stay in sync so no reader sees a stale number.
const writeEntries = (entries, kind) => ({
  fields: kind === 'fields' ? JSON.stringify(entries) : undefined,
  metrics: metricsText(entries),
});

const matches = (entry, key, label) => {
  const wanted = [norm(key), norm(label)].filter(Boolean);
  if (!wanted.length) return false;
  return wanted.includes(norm(entry.key)) || wanted.includes(norm(entry.label));
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Only administrators correct statistics' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const statId = String(body.stat_id || '');
    const reason = String(body.reason || '').trim().slice(0, 500);
    const key = String(body.key || '');
    const label = String(body.label || '');

    if (!ACTIONS.includes(action)) {
      return Response.json({ error: 'Unknown correction' }, { status: 400 });
    }
    if (!reason) {
      return Response.json({ error: 'A reason is required for every correction' }, { status: 400 });
    }
    if (!statId) return Response.json({ error: 'A stat row is required' }, { status: 400 });

    const stat = await base44.asServiceRole.entities.PlayerStat
      .get(statId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!stat) return Response.json({ error: 'That stat row no longer exists' }, { status: 404 });

    const by = {
      corrected_by_name: user.full_name || '',
      corrected_by_email: user.email || '',
    };

    const logCorrection = async (fields) => {
      const record = await base44.asServiceRole.entities.StatCorrection.create({
        player: fields.player || stat.player,
        player_name: fields.player_name || stat.player_name || '',
        stat_row: fields.stat_row || stat.id,
        season: fields.season ?? stat.season ?? '',
        team_name: fields.team_name ?? stat.team_name ?? '',
        action,
        reason,
        ...by,
        ...fields,
      });
      return record;
    };

    const appendHistory = (row, entry) => {
      const history = parseJson(row.corrected_fields, []);
      const list = Array.isArray(history) ? history : [];
      list.push({ ...entry, reason, ...by, at: new Date().toISOString() });
      return list;
    };

    if (action === 'move') {
      const targetId = String(body.target_player_id || '');
      if (!targetId) return Response.json({ error: 'Choose the athlete this belongs to' }, { status: 400 });
      if (targetId === stat.player) {
        return Response.json({ error: 'That row already belongs to this athlete' }, { status: 400 });
      }

      const target = await base44.asServiceRole.entities.Player
        .get(targetId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!target) return Response.json({ error: 'That athlete no longer exists' }, { status: 404 });

      const updated = await base44.asServiceRole.entities.PlayerStat.update(stat.id, {
        player: target.id,
        player_name: target.name || '',
        corrected: true,
        corrected_fields: JSON.stringify(
          appendHistory(stat, {
            key: 'player',
            label: 'Athlete',
            original: stat.player_name || '',
            corrected: target.name || '',
            action: 'move',
          })
        ),
      });

      const correction = await logCorrection({
        player: target.id,
        player_name: target.name || '',
        previous_value: stat.player_name || stat.player || '',
        new_value: target.name || target.id,
      });

      return Response.json({ stat: updated, correction });
    }

    if (action === 'merge') {
      const targetId = String(body.target_stat_id || '');
      if (!targetId || targetId === stat.id) {
        return Response.json({ error: 'Choose the row to keep' }, { status: 400 });
      }

      const target = await base44.asServiceRole.entities.PlayerStat
        .get(targetId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!target) return Response.json({ error: 'That stat row no longer exists' }, { status: 404 });
      if (target.player !== stat.player) {
        return Response.json({ error: 'Merge two rows for the same athlete' }, { status: 400 });
      }

      const source = readEntries(stat);
      const kept = readEntries(target);
      const merged = [...kept.entries];
      const added = [];

      source.entries.forEach((entry) => {
        const at = merged.findIndex((row) => matches(row, entry.key, entry.label));
        if (at === -1) {
          merged.push(entry);
          added.push(entry.label);
        }
      });

      const written = writeEntries(merged, kept.kind === 'fields' ? 'fields' : 'metrics');
      const updated = await base44.asServiceRole.entities.PlayerStat.update(target.id, {
        ...(written.fields ? { fields: written.fields } : {}),
        metrics: written.metrics,
        corrected: true,
        corrected_fields: JSON.stringify(
          appendHistory(target, {
            key: 'merge',
            label: 'Merged row',
            original: `${stat.season || 'Season row'}${stat.team_name ? ` · ${stat.team_name}` : ''}`,
            corrected: `${target.season || 'Season row'}${target.team_name ? ` · ${target.team_name}` : ''}`,
            action: 'merge',
            merged_fields: added,
          })
        ),
      });

      await base44.asServiceRole.entities.PlayerStat.delete(stat.id);

      const correction = await logCorrection({
        stat_row: target.id,
        season: target.season || stat.season || '',
        team_name: target.team_name || stat.team_name || '',
        metric_key: 'merge',
        metric_label: 'Duplicate season row',
        previous_value: `${stat.season || 'Row'} · ${source.entries.length} statistics`,
        new_value: `Merged into ${target.season || 'the kept row'}`,
      });

      return Response.json({ stat: updated, correction, merged: added.length });
    }

    // correct / remove
    if (!key && !label) {
      return Response.json({ error: 'Choose the statistic to change' }, { status: 400 });
    }

    const { kind, entries } = readEntries(stat);
    const index = entries.findIndex((entry) => matches(entry, key, label));
    if (index === -1) {
      return Response.json({ error: 'That statistic is not on this row' }, { status: 404 });
    }

    const entry = entries[index];
    const previous = String(entry.value ?? '');

    if (action === 'correct') {
      const next = String(body.value ?? '').trim();
      if (!next) return Response.json({ error: 'Enter the corrected value' }, { status: 400 });
      if (next === previous) {
        return Response.json({ error: 'That is already the recorded value' }, { status: 400 });
      }
      entries[index] = { ...entry, value: next };
    } else {
      entries.splice(index, 1);
    }

    const written = writeEntries(entries, kind);
    const updated = await base44.asServiceRole.entities.PlayerStat.update(stat.id, {
      ...(written.fields ? { fields: written.fields } : {}),
      metrics: written.metrics,
      corrected: true,
      corrected_fields: JSON.stringify(
        appendHistory(stat, {
          key: entry.key,
          label: entry.label,
          original: previous,
          corrected: action === 'remove' ? '' : String(body.value ?? '').trim(),
          action,
        })
      ),
    });

    const correction = await logCorrection({
      metric_key: entry.key,
      metric_label: entry.label,
      previous_value: previous,
      new_value: action === 'remove' ? '' : String(body.value ?? '').trim(),
    });

    return Response.json({ stat: updated, correction });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}