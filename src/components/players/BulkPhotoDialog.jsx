import { useEffect, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { BTN } from "@/lib/styles";

const MAX_PHOTOS = 30;

const titleFrom = (name) => {
  const cleaned = String(name || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return cleaned || "Club photo";
};

// A whole album at once: every picture joins the athlete's collection and the
// club gallery in one pass, instead of one dialog per photo.
export default function BulkPhotoDialog({ open, onOpenChange, player, onSaved }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const { toast } = useToast();

  useEffect(() => {
    if (open) return;
    setItems((current) => {
      current.forEach((item) => URL.revokeObjectURL(item.preview));
      return [];
    });
    setProgress({ done: 0, total: 0 });
  }, [open]);

  const add = (fileList) => {
    const files = Array.from(fileList || []).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    setItems((current) => {
      const room = MAX_PHOTOS - current.length;
      if (room <= 0) {
        toast({
          title: `Up to ${MAX_PHOTOS} photos at a time`,
          description: "Upload these, then add the rest.",
        });
        return current;
      }
      if (files.length > room) {
        toast({
          title: `Up to ${MAX_PHOTOS} photos at a time`,
          description: `${files.length - room} were left out of this batch.`,
        });
      }
      return [
        ...current,
        ...files.slice(0, room).map((file) => ({
          key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          preview: URL.createObjectURL(file),
        })),
      ];
    });
  };

  const remove = (key) => {
    setItems((current) => {
      const target = current.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return current.filter((item) => item.key !== key);
    });
  };

  const upload = async () => {
    if (!items.length || busy) return;
    setBusy(true);
    const uploaded = [];
    let failed = 0;

    for (let index = 0; index < items.length; index += 1) {
      setProgress({ done: index, total: items.length });
      try {
        const { file_url } = await base44.integrations.Core.UploadPublicFile({
          file: items[index].file,
        });
        uploaded.push({ url: file_url, title: titleFrom(items[index].file.name) });
      } catch {
        failed += 1;
      }
    }
    setProgress({ done: items.length, total: items.length });

    if (!uploaded.length) {
      toast({
        title: "Those photos didn't upload",
        description: "Try again, or add fewer at a time.",
        variant: "destructive",
      });
      setBusy(false);
      return;
    }

    try {
      const response = await base44.functions.invoke("addPlayerPhotos", {
        player_id: player.id,
        photos: uploaded,
      });
      const added = response.data?.added ?? uploaded.length;
      toast({
        title: `${added} ${added === 1 ? "photo" : "photos"} added`,
        description: `${player?.name || "The profile"}'s collection is updated.${
          failed ? ` ${failed} couldn't be uploaded.` : ""
        }`,
      });
      items.forEach((item) => URL.revokeObjectURL(item.preview));
      setItems([]);
      onOpenChange(false);
      onSaved?.();
    } catch {
      toast({
        title: "The photos uploaded but didn't reach the profile",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
      setProgress({ done: 0, total: 0 });
    }
  };

  const uploading = busy && progress.total > 0;
  const shown = Math.min(progress.done + 1, progress.total);

  return (
    <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="display text-2xl tracking-tight">Add photos</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            Choose as many pictures as you like. Every one joins{" "}
            {player?.name ? `${player.name}'s` : "the"} collection and the club gallery.
          </DialogDescription>
        </DialogHeader>

        {/* The input itself covers the panel, so a tap on a phone opens the
            device's photo picker natively instead of relying on a scripted click. */}
        <label
          className={`relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-border bg-secondary/40 px-5 py-8 text-center transition-colors hover:border-accent ${
            busy ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
          ) : (
            <Upload className="h-5 w-5 text-accent" />
          )}
          <span className="text-sm font-semibold">
            {uploading ? `Uploading ${shown} of ${progress.total}` : "Choose photos from this device"}
          </span>
          <span className="text-[11px] text-muted-foreground">
            Select several at once, up to {MAX_PHOTOS}.
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onChange={(event) => {
              add(event.target.files);
              event.target.value = "";
            }}
          />
        </label>

        {items.length ? (
          <div className="max-h-64 overflow-y-auto">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="eyebrow text-muted-foreground">{items.length} ready to add</p>
              {!busy ? (
                <button
                  type="button"
                  onClick={() => {
                    items.forEach((item) => URL.revokeObjectURL(item.preview));
                    setItems([]);
                  }}
                  className={BTN.small}
                >
                  Clear all
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((item) => (
                <div key={item.key} className="relative aspect-square overflow-hidden border border-border bg-secondary">
                  <Image
                    src={item.preview}
                    alt={item.file.name}
                    fittingType="fill"
                    className="h-full w-full object-cover"
                  />
                  {!busy ? (
                    <button
                      type="button"
                      onClick={() => remove(item.key)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-primary/80 text-primary-foreground transition-colors hover:bg-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Photos are stored publicly — anyone with the link can open them. If the profile has no photo
          yet, the first one becomes the profile photo.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => onOpenChange(false)} disabled={busy} className={BTN.ghost}>
            Cancel
          </button>
          <button type="button" onClick={upload} disabled={busy || !items.length} className={BTN.accent}>
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {items.length ? `Add ${items.length} ${items.length === 1 ? "photo" : "photos"}` : "Add photos"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}