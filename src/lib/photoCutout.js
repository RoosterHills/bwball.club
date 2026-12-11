// Browser-side headshot background removal using @imgly/background-removal.
// Dynamically imported only when a user selects the "headshot" crop so it adds
// zero initial bundle weight to the rest of the app. Results are cached per URL.

const cache = new Map();
const pending = new Map();

export async function removePhotoBackground(imageUrl) {
  if (!imageUrl) return null;
  if (cache.has(imageUrl)) return cache.get(imageUrl);
  if (pending.has(imageUrl)) return pending.get(imageUrl);

  const task = (async () => {
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await removeBackground(imageUrl, {
        output: { format: "image/png", quality: 0.92 },
      });
      const objectUrl = URL.createObjectURL(blob);
      cache.set(imageUrl, { objectUrl, blob });
      return { objectUrl, blob };
    } catch {
      return null;
    } finally {
      pending.delete(imageUrl);
    }
  })();

  pending.set(imageUrl, task);
  return task;
}
