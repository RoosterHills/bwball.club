import { useState } from "react";
import { Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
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

// Club moderation: an admin can pull a photo from the gallery, which also drops
// every athlete tag pointing at it.
export default function RemovePhotoButton({ asset, onRemoved }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await base44.entities.PlayerPhotoTag.deleteMany({ media: asset.id });
      await base44.entities.MediaAsset.delete(asset.id);
      toast({ title: "Photo removed", description: `“${asset.title}” is no longer in the gallery.` });
      setOpen(false);
      onRemoved?.();
    } catch {
      toast({
        title: "That photo couldn't be removed",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-destructive/80 transition-colors hover:text-destructive"
      >
        <Trash2 className="h-3 w-3" /> Remove
      </button>

      <AlertDialog open={open} onOpenChange={busy ? undefined : setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this photo?</AlertDialogTitle>
            <AlertDialogDescription>
              “{asset.title}” leaves the club gallery and every athlete's collection. This cannot be
              undone.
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
              {busy ? "Removing" : "Remove photo"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}