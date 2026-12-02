import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Moderation: the club's staff pull a photo from the gallery, which also drops
// every athlete tag pointing at it.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const accessLevel = user.data?.access_level || user.access_level;
    const isAdmin = user.role === 'admin';
    const isCoach = accessLevel === 'coach' || accessLevel === 'team_admin';
    if (!isAdmin && !isCoach) {
      return Response.json({ error: 'Only admins and coaches remove photos' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const mediaId = String(body.media_id || '');
    if (!mediaId) return Response.json({ error: 'Photo id is required' }, { status: 400 });

    await base44.asServiceRole.entities.PlayerPhotoTag.deleteMany({ media: mediaId });
    await base44.asServiceRole.entities.MediaAsset
      .delete(mediaId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));

    return Response.json({ removed: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}