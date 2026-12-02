import { useEffect, useState } from "react";
import { FolderPlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { joinTags, parseTags } from "@/lib/photoTags";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const BLANK = { id: "", name: "", description: "", tagsText: "" };

// Staff only: the club's album folders and the tags members may file photos under.
export default function AlbumManager({ open, onOpenChange, albums = [], onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) setForm(BLANK);
  }, [open]);

  const edit = (album) =>
    setForm({
      id: album.id,
      name: album.name || "",
      description: album.description || "",
      tagsText: album.tags || "",
    });

  const tags = parseTags(form.tagsText);
  const patch = (values) => setForm((current) => ({ ...current, ...values }));

  const save = async () => {
    if (!form.name.trim() || busy) return;
    setBusy(true);
    try {
      await base44.functions.invoke("savePhotoAlbum", {
        action: form.id ? "update" : "create",
        id: form.id,
        album: { name: form.name, description: form.description, tags: form.tagsText },
      });
      toast({ title: form.id ? "Album updated" : "Album created", description: form.name });
      setForm(BLANK);
      onSaved?.();
    } catch {
      toast({
        title: "That album didn't save",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await base44.functions.invoke("savePhotoAlbum", { action: "delete", id: form.id });
      toast({
        title: "Album deleted",
        description: "Its photos stay in the gallery, just not in an album.",
      });
      setForm(BLANK);
      setConfirmOpen(false);
      onSaved?.();
    } catch {
      toast({
        title: "That album couldn't be deleted",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="display text-2xl tracking-tight">Albums &amp; tags</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              Albums are the club's folders — team outings, field improvements, championships. The
              tags on each album are the choices members see when they file a photo, so nothing is
              typed from scratch.
            </DialogDescription>
          </DialogHeader>

          <div className="grid max-h-[62vh] gap-5 overflow-y-auto pr-1 sm:grid-cols-[200px_1fr]">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setForm(BLANK)}
                className={cn(
                  "flex w-full items-center gap-2 border px-3 py-2 text-left text-[12px] font-semibold transition-colors",
                  !form.id ? "border-accent text-accent" : "border-border hover:border-accent"
                )}
              >
                <Plus className="h-3.5 w-3.5" /> New album
              </button>

              {albums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => edit(album)}
                  className={cn(
                    "w-full border px-3 py-2 text-left transition-colors",
                    form.id === album.id
                      ? "border-accent bg-accent/5"
                      : "border-border hover:border-accent"
                  )}
                >
                  <span className="block truncate text-[12px] font-semibold">{album.name}</span>
                  <span className="num mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {parseTags(album.tags).length} tags
                  </span>
                </button>
              ))}

              {!albums.length ? (
                <p className="border border-dashed border-border px-3 py-3 text-[11px] leading-relaxed text-muted-foreground">
                  No albums yet. Start with one like Team Outings.
                </p>
              ) : null}
            </div>

            <div className="space-y-3">
              <div>
                <label className={LABEL} htmlFor="album-name">
                  Album name
                </label>
                <input
                  id="album-name"
                  value={form.name}
                  disabled={busy}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder="Team Outings"
                  className={INPUT}
                />
              </div>

              <div>
                <label className={LABEL} htmlFor="album-description">
                  What belongs in it
                </label>
                <textarea
                  id="album-description"
                  value={form.description}
                  disabled={busy}
                  rows={2}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder="Bus rides, team dinners, the dugout before the first pitch."
                  className={INPUT}
                />
              </div>

              <div>
                <label className={LABEL} htmlFor="album-tags">
                  Tags members can choose
                </label>
                <input
                  id="album-tags"
                  value={form.tagsText}
                  disabled={busy}
                  onChange={(event) => patch({ tagsText: event.target.value })}
                  placeholder="Bus ride, Team dinner, Trophy"
                  className={INPUT}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Separate them with commas. Members pick from these, they never type their own.
                </p>
                {tags.length ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tags.map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-[3px] bg-secondary px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground/70"
                      >
                        {label}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            patch({ tagsText: joinTags(tags.filter((tag) => tag !== label)) })
                          }
                          aria-label={`Remove ${label}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                {form.id ? (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-destructive/80 transition-colors hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" /> Delete album
                  </button>
                ) : (
                  <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    New folder
                  </span>
                )}
                <button
                  type="button"
                  onClick={save}
                  disabled={busy || !form.name.trim()}
                  className={BTN.accent}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FolderPlus className="h-3.5 w-3.5" />
                  )}
                  {form.id ? "Save album" : "Create album"}
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={busy ? undefined : setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{form.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The photos stay in the gallery, but they leave this album and its tag choices go away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                remove();
              }}
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {busy ? "Deleting" : "Delete album"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}