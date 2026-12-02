import TagPicker from "@/components/gallery/TagPicker";
import { parseTags } from "@/lib/photoTags";
import { INPUT, LABEL } from "@/lib/styles";

// Where the batch is filed for the whole organization: an album like Team
// Outings, plus the tags that album offers.
export default function PhotoAlbumPicker({ albums = [], albumId, tags = [], onChange, disabled }) {
  const album = albums.find((row) => row.id === albumId) || null;
  const choices = parseTags(album?.tags);

  return (
    <div className="space-y-2">
      <div>
        <label className={LABEL} htmlFor="photo-album">
          Album (optional)
        </label>
        <select
          id="photo-album"
          value={albumId}
          disabled={disabled}
          onChange={(event) => onChange({ albumId: event.target.value, tags: [] })}
          className={INPUT}
        >
          <option value="">No album — team gallery only</option>
          {albums.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>
      </div>

      {album ? (
        choices.length ? (
          <div>
            <p className={LABEL}>Tags in {album.name}</p>
            <TagPicker
              tags={choices}
              selected={tags}
              onChange={(next) => onChange({ albumId, tags: next })}
              disabled={disabled}
            />
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            This album has no tags yet. An admin or coach can add them from the gallery.
          </p>
        )
      ) : null}
    </div>
  );
}