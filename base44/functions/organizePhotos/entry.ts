import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Staff review: move gallery photos into an album and set the tags they carry.
const MAX_PHOTOS = 50;
const MAX_TAGS = 12;
const MAX_TAG_LENGTH = 40;

const normalizeTags = (value) => {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [
    ...new Set(
      list
        .map((tag) => String(tag || '').trim().slice(0, MAX_TAG_LENGTH))
        .filter(Boolean)
    ),
  ].slice(0, MAX_TAGS);
};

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
      return Response.json({ error: 'Only admins and coaches organize photos' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const ids = (Array.isArray(body.media_ids) ? body.media_ids : [])
      .map((id) => String(id || ''))
      .filter(Boolean)
      .slice(0, MAX_PHOTOS);
    if (!ids.length) return Response.json({ error: 'No photos selected' }, { status: 400 });

    const albumId = String(body.album_id || '');
    let albumName = '';
    if (albumId) {
      const album = await base44.asServiceRole.entities.PhotoAlbum
        .get(albumId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!album) return Response.json({ error: 'Album not found' }, { status: 404 });
      albumName = album.name;
    }

    const tags = normalizeTags(body.tags).join(', ');
    await base44.asServiceRole.entities.MediaAsset.bulkUpdate(
      ids.map((id) => ({ id, album: albumId, album_name: albumName, tags }))
    );

    return Response.json({ updated: ids.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}