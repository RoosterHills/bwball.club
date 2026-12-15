import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// A whole album in one pass. Every photo becomes a club gallery asset, and each
// athlete tagged on it gets the photo in their own collection — the profile, the
// recruiting page and the card builder all read that same tag.
const MAX_PHOTOS = 100;
const MAX_PLAYERS = 40;
const SHOT_TYPES = ['portrait', 'action', 'team', 'celebration', 'other'];
const MAX_TAGS = 12;
const MAX_TAG_LENGTH = 40;

// Tags are chosen from the album's list, never typed freehand by a member.
const normalizeTags = (value) => {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  return [
    ...new Set(
      list.map((tag) => String(tag || '').trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean)
    ),
  ].slice(0, MAX_TAGS);
};

// Six requests at a time: a Worker holds six connections.
const chunked = async (list, size, fn) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    const settled = await Promise.allSettled(list.slice(i, i + size).map(fn));
    settled.forEach((result) => out.push(result.status === 'fulfilled' ? result.value : null));
  }
  return out;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const playerId = String(body.player_id || '');

    const photos = (Array.isArray(body.photos) ? body.photos : [])
      .map((photo) => ({
        url: String(photo?.url || '').trim(),
        title: String(photo?.title || '').trim(),
        shotType: SHOT_TYPES.includes(photo?.shot_type) ? photo.shot_type : 'action',
        cardCandidate: Boolean(photo?.card_candidate),
        recruitingCandidate: Boolean(photo?.recruiting_candidate),
        players: Array.isArray(photo?.players)
          ? [...new Set(photo.players.map((id) => String(id || '')).filter(Boolean))].slice(0, MAX_PLAYERS)
          : [],
      }))
      .filter((photo) => /^https:\/\//.test(photo.url))
      .slice(0, MAX_PHOTOS);

    if (!photos.length) return Response.json({ error: 'No photos provided' }, { status: 400 });

    // An upload started from a profile carries that athlete; an album started from
    // the club gallery carries none, and the roster chips decide who is tagged.
    // Service-role read so ownership still works after owner_emails field-lock
    const player = playerId
      ? await base44.asServiceRole.entities.Player.get(playerId).catch((e) =>
          e.status === 404 || e.status === 403 ? null : Promise.reject(e)
        )
      : null;
    if (playerId && !player) return Response.json({ error: 'Player not found' }, { status: 404 });

    const email = String(user.email || '').toLowerCase();
    const owners = String(player?.owner_emails || '')
      .toLowerCase()
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const linked = new Set([
      ...owners,
      ...String(player?.guardian_emails || '')
        .toLowerCase()
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      String(player?.parent1_email || '').toLowerCase(),
      String(player?.parent2_email || '').toLowerCase(),
      String(player?.player_email || '').toLowerCase(),
    ]);
    const isAdmin = user.role === 'admin';

    // A closed club: every approved parent, player and coach may add photos.
    const accessStatus = user.data?.access_status || user.access_status;
    if (!isAdmin && accessStatus !== 'approved') {
      return Response.json({ error: 'Only club members can add photos' }, { status: 403 });
    }

    // Only the club and the athlete's own family set its preferred photos.
    const canStyleProfile = isAdmin || (player ? linked.has(email) : false);

    // Names come from the club record, never from typed input.
    const taggedIds = [
      ...new Set(
        photos.flatMap((photo) =>
          photo.players.length ? photo.players : player ? [player.id] : []
        )
      ),
    ];
    const roster = await base44.asServiceRole.entities.Player.filter({ id: { $in: taggedIds } });
    const byId = new Map(roster.map((row) => [row.id, row]));

    const teamId = String(body.team_id || player?.team || '');
    const sportId = String(body.sport_id || player?.sport || '');
    const seasonName = String(body.season_name || '');
    const galleryName = String(body.gallery || '');

    // An album files the batch under an organization folder (team outings, field
    // improvements). Its name comes from the album record, never from the client.
    const albumId = String(body.album_id || '');
    let albumName = '';
    if (albumId) {
      const album = await base44.asServiceRole.entities.PhotoAlbum
        .get(albumId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!album) return Response.json({ error: 'Album not found' }, { status: 404 });
      albumName = album.name;
    }
    const batchTags = normalizeTags(body.tags).join(', ');

    const assets = await chunked(photos, 6, (photo) =>
      base44.asServiceRole.entities.MediaAsset.create({
        title: photo.title || (player ? `${player.name} photo` : 'Club photo'),
        image: photo.url,
        category: 'gallery',
        privacy: 'public',
        team: teamId,
        sport: sportId,
        season: String(body.season_id || ''),
        gallery: galleryName,
        album: albumId,
        album_name: albumName,
        tags: batchTags,
        photographer: user.full_name || user.email || '',
      })
    );

    const jobs = [];
    photos.forEach((photo, index) => {
      const asset = assets[index];
      if (!asset) return;
      const ids = photo.players.length ? photo.players : player ? [player.id] : [];
      ids.forEach((id) => {
        const target = byId.get(id);
        if (target) jobs.push({ photo, asset, target });
      });
    });

    const tags = await chunked(jobs, 6, ({ photo, asset, target }) =>
      base44.asServiceRole.entities.PlayerPhotoTag.create({
        player: target.id,
        player_name: target.name,
        media: asset.id,
        media_title: asset.title,
        image: photo.url,
        team: teamId,
        season: seasonName,
        sport: sportId,
        tag_type: isAdmin ? 'admin_tag' : 'family_tag',
        status: 'approved',
        requested_by_email: user.email || '',
        shot_type: photo.shotType,
        card_candidate: photo.cardCandidate,
        recruiting_candidate: photo.recruitingCandidate,
      })
    );

    if (canStyleProfile) {
      // A flagged photo becomes the athlete's preferred image only where nothing
      // has been chosen yet — a family's own pick is never overwritten.
      const preferred = new Map();
      jobs.forEach(({ photo, target }) => {
        const entry = preferred.get(target.id) || { player: target, card: '', recruiting: '' };
        if (photo.cardCandidate && !entry.card) entry.card = photo.url;
        if (photo.recruitingCandidate && !entry.recruiting) entry.recruiting = photo.url;
        preferred.set(target.id, entry);
      });

      const updates = [];
      preferred.forEach((entry) => {
        const changes = {};
        if (entry.card && !entry.player.card_photo) changes.card_photo = entry.card;
        if (entry.recruiting && !entry.player.recruiting_photo) changes.recruiting_photo = entry.recruiting;
        if (Object.keys(changes).length) updates.push({ id: entry.player.id, ...changes });
      });

      if (updates.length) await base44.asServiceRole.entities.Player.bulkUpdate(updates);

      // The first photos on a bare profile also become the profile photo.
      if (player) {
        const selfChanges = {};
        if (!player.profile_photo) selfChanges.profile_photo = photos[0].url;
        if (!player.photo) selfChanges.photo = photos[0].url;
        if (Object.keys(selfChanges).length) {
          await base44.asServiceRole.entities.Player.update(player.id, selfChanges);
        }
      }
    }

    // The club keeps an eye on what reaches the gallery: every batch that did not
    // come from an admin is mailed to the admins so they can remove anything that
    // should not be there.
    if (!isAdmin) {
      try {
        const admins = await base44.asServiceRole.entities.User.filter({ role: 'admin' });
        const recipients = [
          ...new Set(admins.map((row) => String(row.email || '').trim()).filter(Boolean)),
        ].slice(0, 5);
        const who = user.full_name || user.email || 'A club member';
        const where = [
          albumName,
          galleryName,
          `${photos.length} photo${photos.length === 1 ? '' : 's'}`,
        ]
          .filter(Boolean)
          .join(' · ');
        await Promise.allSettled(
          recipients.map((to) =>
            base44.asServiceRole.integrations.Core.SendEmail({
              to,
              subject: `New photos in the gallery: ${where}`,
              body: `${who} added ${photos.length} photo${photos.length === 1 ? '' : 's'} to the club gallery${albumName ? ` in ${albumName}` : ''}${galleryName ? ` (${galleryName})` : ''}.\n\nReview the gallery and remove anything that should not be there: https://big-walnut-hq.base44.app/gallery\n\nEvery photo is live for club members now.`,
            })
          )
        );
      } catch {
        // A missed notification never blocks the upload.
      }
    }

    return Response.json({
      added: tags.filter(Boolean).length,
      photos: photos.length,
      players: taggedIds.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}