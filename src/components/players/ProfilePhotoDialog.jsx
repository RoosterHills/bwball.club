import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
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

// The athlete has no photo on record yet, so the family (or the club) uploads the
// first one straight from the profile instead of hunting through the dashboard.
export default function ProfilePhotoDialog({ open, onOpenChange, player, onSaved }) {
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const { toast } = useToast();

  const upload = async (file) => {
    if (!file || busy) return;
    setBusy(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      const changes = { profile_photo: file_url };
      if (!player?.photo) changes.photo = file_url;
      await base44.functions.invoke("updatePlayerProfile", {
        player_id: player.id,
        changes,
      });
      toast({
        title: "Photo added",
        description: `${player?.name || "The profile"} is updated.`,
      });
      onOpenChange(false);
      onSaved?.();
    } catch {
      toast({
        title: "That photo didn't upload",
        description: "Try a different image, or try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="display text-2xl tracking-tight">Add a photo</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            This becomes {player?.name ? `${player.name}'s` : "the"} profile photo, shown on the
            profile, the recruiting page and the cards.
          </DialogDescription>
        </DialogHeader>

        {/* The input itself covers the panel, so a tap on a phone opens the
            device's photo picker natively instead of relying on a scripted click. */}
        <label
          className={`relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-border bg-secondary/40 px-5 py-10 text-center transition-colors hover:border-accent ${
            busy ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
          ) : (
            <Upload className="h-5 w-5 text-accent" />
          )}
          <span className="text-sm font-semibold">
            {busy ? "Uploading the photo" : "Choose a photo from this device"}
          </span>
          <span className="text-[11px] text-muted-foreground">
            A portrait or an action shot both work.
          </span>
          <input
            ref={input}
            type="file"
            accept="image/*"
            disabled={busy}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) upload(file);
            }}
          />
        </label>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Photos are stored publicly — anyone with the link can open them. You can swap the photo any
          time from the profile editor.
        </p>

        <div className="flex justify-end">
          <button type="button" onClick={() => onOpenChange(false)} className={BTN.ghost}>
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}