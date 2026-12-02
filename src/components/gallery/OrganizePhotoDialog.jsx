import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import TagPicker from "@/components/gallery/TagPicker";
import { parseTags } from "@/lib/photoTags";
import { BTN, INPUT, LABEL } from "@/lib/styles";

// Staff review: file one gallery photo into an album and set the tags it carries.
export default function OrganizePhotoDialog({ open, onOpenChange, asset, albums = [], onSaved }) {
  const { toast } = useToast();
  const [albumId, setAlbumId] = useState("");
  const [tags, setTags] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !asset) return;
    setAlbumId(asset.album || "");
    setTags(parseTags(asset.tags));
  }, [open, asset?.id, asset?.album, asset?.tags]);

  const album = albums.find((row) => row.id === albumId) || null;
  const choices = album ? parseTags(album.tags) : parseTags(asset?.tags);

  const changeAlbum = (nextId) => {
    const next = albums.find((row) => row.id === nextId) || null;
    const allowed = next ? parseTags(next.tags) : [];
    setAlbumId(nextId);
    setTags((current) => current.filter((tag) => allowed.includes(tag)));
  };

  const save = async () => {
    if (busy || !asset) return;
    setBusy(true);
    try {
      await base44.functions.invoke("organizePhotos", {
        media_ids: [asset.id],
        album_id: albumId,
        tags,
      });
      toast({ title: "Photo organized", description: asset.title });
      onOpenChange(false);
      onSaved?.();
    } catch {
      toast({
        title: "That change didn't save",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="display text-2xl tracking-tight">Album &amp; tags</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {asset?.title} — file it where members will look for it, then tag what it shows.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className={LABEL} htmlFor="organize-album">
              Album
            </label>
            <select
              id="organize-album"
              value={albumId}
              disabled={busy}
              onChange={(event) => changeAlbum(event.target.value)}
              className={INPUT}
            >
              <option value="">No album</option>
              {albums.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className={LABEL}>Tags</p>
            {choices.length ? (
              <TagPicker
                tags={choices}
                selected={tags}
                onChange={setTags}
                disabled={busy}
              />
            ) : (
              <p className="border border-dashed border-border px-3 py-3 text-[11px] leading-relaxed text-muted-foreground">
                This album has no tags yet. Add them under Manage albums.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={busy}
            className={BTN.ghost}
          >
            Cancel
          </button>
          <button type="button" onClick={save} disabled={busy} className={BTN.accent}>
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}