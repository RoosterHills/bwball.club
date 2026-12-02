import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Reads one already-uploaded photo and reports which athletes from the given
// roster it can actually identify — jersey numbers and names it can see. The
// coach approves or edits the suggestion; nothing is saved here.
const PHOTO_TYPES = ['portrait', 'action', 'team', 'celebration', 'other'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const imageUrl = String(body.image_url || '').trim();
    if (!/^https:\/\//.test(imageUrl)) {
      return Response.json({ error: 'image_url must be a public https URL' }, { status: 400 });
    }

    const roster = (Array.isArray(body.roster) ? body.roster : [])
      .slice(0, 40)
      .map((row) => ({
        id: String(row?.id || ''),
        name: String(row?.name || '').trim(),
        jersey: String(row?.jersey_number || '').replace(/[^0-9]/g, ''),
      }))
      .filter((row) => row.id && row.name);

    if (!roster.length) return Response.json({ error: 'roster is required' }, { status: 400 });

    const rosterLine = roster
      .map((row) => `${row.name}${row.jersey ? ` (#${row.jersey})` : ''}`)
      .join(', ');

    const prompt = `You are a youth sports photo assistant helping a coach tag one photo.

The club roster for this team is:
${rosterLine}

Look at the attached photo carefully and report only what you can actually see:
- detected_jerseys: jersey numbers clearly visible on the athletes (digits only, e.g. "12"). Leave empty if the numbers are not legible.
- detected_names: athlete names that appear legibly on uniforms or name plates, spelled exactly as the roster spells them. Leave empty if none are legible.
- athlete_count: how many athletes appear in the photo.
- photo_type: one of portrait, action, team, celebration, other.
- note: one short sentence describing what you can see and what you are unsure about.

Never guess. If a number or name is not clearly readable, leave it out. Do not invent names that are not on the roster.`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: [imageUrl],
      response_json_schema: {
        type: 'object',
        properties: {
          detected_jerseys: { type: 'array', items: { type: 'string' } },
          detected_names: { type: 'array', items: { type: 'string' } },
          athlete_count: { type: 'number' },
          photo_type: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['detected_jerseys', 'detected_names', 'athlete_count'],
      },
    });

    const jerseySet = new Set(
      (result.detected_jerseys || [])
        .map((value) => String(value).replace(/[^0-9]/g, ''))
        .filter(Boolean)
    );
    const nameSet = new Set(
      (result.detected_names || [])
        .map((value) => String(value).trim().toLowerCase())
        .filter(Boolean)
    );

    const matched = roster.filter((row) => {
      if (row.jersey && jerseySet.has(row.jersey)) return true;
      return nameSet.has(row.name.toLowerCase());
    });

    const photoType = PHOTO_TYPES.includes(result.photo_type) ? result.photo_type : '';

    return Response.json({
      players: matched.map((row) => row.id),
      athlete_count: Number(result.athlete_count) || 0,
      photo_type: photoType,
      note: result.note || '',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}