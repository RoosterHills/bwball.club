import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN, INPUT, LABEL } from "@/lib/styles";

// "I'm in this photo": creates a relationship row between an existing gallery
// photo and a player. The photo itself is untouched.
export default function TagPhotoDialog({ open, onOpenChange, media, players = [], onDone }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [playerId, setPlayerId] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const player = players.find((p) => p.id === playerId);
    if (!player) return;
    setSaving(true);
    try {
      await base44.entities.PlayerPhotoTag.create({
        player: player.id,
        player_name: player.name,
        media: media.id,
        media_title: media.title,
        image: media.image,
        team: media.team || player.team || "",
        season: media.season || "",
        sport: media.sport || player.sport || "",
        event_name: media.event_name || "",
        tournament: media.tournament || "",
        location: media.location || "",
        tag_type: "self_claim",
        status: "pending",
        note,
        requested_by_email: user?.email || "",
      });
      toast({
        title: "Sent for review",
        description: `Once the club confirms it, this photo joins ${player.name}'s collection.`,
      });
      onOpenChange(false);
      setPlayerId("");
      setNote("");
      onDone?.();
    } catch {
      toast({ title: "Could not tag this photo", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">I'm in this photo</DialogTitle>
        </DialogHeader>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {media?.title}. The photo stays in the club gallery — we just add it to the player's
          collection too.
        </p>

        <div>
          <label className={LABEL} htmlFor="tag-player">
            Which player?
          </label>
          <select
            id="tag-player"
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className={INPUT}
          >
            <option value="">Choose a player</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL} htmlFor="tag-note">
            Where are you in the photo?
          </label>
          <input
            id="tag-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT}
            placeholder="Back row, third from the left"
          />
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={saving || !playerId}
          className={BTN.primary}
        >
          {saving ? "Sending" : "Add me to this photo"}
        </button>
      </DialogContent>
    </Dialog>
  );
}