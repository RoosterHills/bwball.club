import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// One batch of photos for one athlete. Each photo becomes a club gallery asset
// and a tag on the player, so a family can add a whole album instead of one
// picture at a time. Families may only do this for a player they own.
const MAX_PHOTOS = 40;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const playerId = body.player_id;
    if (!playerId) return Response.json({ error: 'player_id is required' }, { status: 400 });

    const photos = (Array.isArray(body.photos) ? body.photos : [])
      .map((photo) => ({
        url: String(photo?.url || '').trim(),
        title: String(photo?.title || '').trim(),
      }))
      .filter((photo) => /^https:\/\//.test(photo.url))
      .slice(0, MAX_PHOTOS);

    if (!photos.length) return Response.json({ error: 'No photos provided' }, { status: 400 });

    const player = await base44.entities.Player.get(playerId).catch((e) =>
      e.status === 404 || e.status === 403 ? null : Promise.reject(e)
    );
    if (!player) return Response.json({ error: 'Player not found' }, { status: 404 });

    const email = String(user.email || '').toLowerCase();
    const owners = String(player.owner_emails || '')
      .toLowerCase()
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const isAdmin = user.role === 'admin';

    if (!isAdmin && !owners.includes(email)) {
      return Response.json({ error: 'Not an approved owner of this player' }, { status: 403 });
    }

    const shared = {
      team: player.team || '',
      season: player.season || '',
      sport: player.sport || '',
    };

    const assets = await Promise.all(
      photos.map((photo) =>
        base44.asServiceRole.entities.MediaAsset.create({
          title: photo.title || `${player.name} photo`,
          image: photo.url,
          category: 'gallery',
          privacy: 'public',
          ...shared,
        })
      )
    );

    const tags = await Promise.all(
      assets.map((asset, index) =>
        base44.asServiceRole.entities.PlayerPhotoTag.create({
          player: player.id,
          player_name: player.name,
          media: asset.id,
          media_title: asset.title,
          image: photos[index].url,
          ...shared,
          tag_type: isAdmin ? 'admin_tag' : 'family_tag',
          status: 'approved',
          requested_by_email: user.email || '',
        })
      )
    );

    // The first photos on a bare profile also become the profile photo.
    const changes = {};
    if (!player.profile_photo) changes.profile_photo = photos[0].url;
    if (!player.photo) changes.photo = photos[0].url;
    if (Object.keys(changes).length) {
      await base44.asServiceRole.entities.Player.update(player.id, changes);
    }

    return Response.json({
      added: tags.length,
      photos: tags.map((tag) => ({ id: tag.id, image: tag.image })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}