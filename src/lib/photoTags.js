// Photos carry their tags as one comma-separated string, the same way the rest
// of the club stores lists. These keep every screen reading them the same way.
export const parseTags = (value) =>
  String(value || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

export const joinTags = (list) =>
  [...new Set((list || []).map((tag) => String(tag).trim()).filter(Boolean))].join(", ");

export const distinctTags = (photos) => {
  const seen = new Map();
  (photos || []).forEach((photo) => {
    parseTags(photo?.tags).forEach((tag) => {
      seen.set(tag, (seen.get(tag) || 0) + 1);
    });
  });
  return Array.from(seen.keys()).sort((a, b) => a.localeCompare(b));
};