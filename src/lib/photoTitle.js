/**
 * Camera exports often land as IMG_0856 / DSC_1234. Hide those on cards and
 * prefer a human gallery/team label until a coach adds a real caption.
 */

const RAW_CAMERA_RE =
  /^(?:IMG|DSC|DSCN|PXL|MVIMG|VID|PIC|PHOTO|Screenshot|Screen\s*Shot|Camera|WhatsApp\s*Image)[-_\s.]?\d+/i;
const RAW_TIMESTAMP_RE = /^\d{8}[_-]\d{4,6}/;
const RAW_FILE_RE = /^[a-f0-9]{8,}(?:[-_][a-f0-9]+)*\.(?:jpe?g|png|heic|webp|gif)$/i;

export function isRawCameraFilename(title = "") {
  const raw = String(title || "").trim();
  if (!raw) return true;
  const base = raw.split(/[/\\]/).pop() || raw;
  const bare = base.replace(/\.(jpe?g|png|heic|webp|gif)$/i, "");
  if (RAW_CAMERA_RE.test(bare) || RAW_CAMERA_RE.test(base)) return true;
  if (RAW_TIMESTAMP_RE.test(bare)) return true;
  if (RAW_FILE_RE.test(base)) return true;
  // Pure numeric camera dumps: 0856, 12345
  if (/^\d{3,8}$/.test(bare)) return true;
  return false;
}

/**
 * Prefer a real caption/title; otherwise fall back to gallery/team/season label.
 */
export function displayPhotoTitle(title, fallback = "Club photo") {
  const raw = String(title || "").trim();
  if (!raw || isRawCameraFilename(raw)) {
    return String(fallback || "Club photo").trim() || "Club photo";
  }
  return raw;
}

/** Normalize MediaAsset / PlayerPhotoTag / loose objects for the lightbox. */
export function toLightboxPhoto(item = {}, extras = {}) {
  const title = item.title || item.media_title || extras.title || "";
  const tag =
    extras.tag ||
    item.album_name ||
    item.gallery ||
    item.player_name ||
    [item.event_name, item.tournament, item.season, item.location].filter(Boolean).join(" · ") ||
    item.team_name ||
    "";
  const fallback = tag || extras.fallback || "Club photo";
  return {
    id: item.id || extras.id || title || item.image,
    src: item.image || item.src || extras.src || "",
    title: displayPhotoTitle(title, fallback),
    rawTitle: title,
    caption: item.caption || extras.caption || "",
    credit: item.photographer || item.uploaded_by_name || item.credit || extras.credit || "",
    tag,
  };
}
