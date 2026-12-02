import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Organization albums are run by the coaching staff: admins, coaches and team
// admins create the folders and decide which tags members may file photos under.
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
      return Response.json({ error: 'Only admins and coaches manage albums' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'create');
    const id = String(body.id || '');
    const album = body.album || {};

    if (action === 'delete') {
      if (!id) return Response.json({ error: 'Album id is required' }, { status: 400 });
      await base44.asServiceRole.entities.PhotoAlbum
        .delete(id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      // The photos stay in the gallery; they simply stop being filed under the album.
      await base44.asServiceRole.entities.MediaAsset.updateMany(
        { album: id },
        { $set: { album: '', album_name: '' } }
      );
      return Response.json({ deleted: true });
    }

    const name = String(album.name || '').trim().slice(0, 80);
    if (!name) return Response.json({ error: 'Give the album a name' }, { status: 400 });

    const payload = {
      name,
      description: String(album.description || '').trim().slice(0, 500),
      tags: normalizeTags(album.tags).join(', '),
      active: album.active !== false,
    };

    if (action === 'update') {
      if (!id) return Response.json({ error: 'Album id is required' }, { status: 400 });
      const existing = await base44.asServiceRole.entities.PhotoAlbum
        .get(id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!existing) return Response.json({ error: 'Album not found' }, { status: 404 });

      const updated = await base44.asServiceRole.entities.PhotoAlbum.update(id, payload);
      // Keep the album name copied onto every photo in step with the album.
      if (existing.name !== name) {
        await base44.asServiceRole.entities.MediaAsset.updateMany(
          { album: id },
          { $set: { album_name: name } }
        );
      }
      return Response.json({ album: updated });
    }

    const total = await base44.asServiceRole.entities.PhotoAlbum.count();
    const created = await base44.asServiceRole.entities.PhotoAlbum.create({
      ...payload,
      sort_order: Number(total) || 0,
    });
    return Response.json({ album: created });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}