import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN, INPUT, LABEL } from "@/lib/styles";

const RELATIONSHIPS = [
  { value: "parent", label: "Parent" },
  { value: "self", label: "I'm the player" },
  { value: "guardian", label: "Guardian" },
  { value: "family", label: "Family member" },
  { value: "coach", label: "Coach" },
];

export default function ClaimDialog({ open, onOpenChange, player, onSubmitted }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [relationship, setRelationship] = useState("parent");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await base44.entities.PlayerClaim.create({
        player: player.id,
        player_name: player.name,
        claimant_name: user?.full_name || user?.email || "",
        claimant_email: user?.email || "",
        relationship,
        message,
      });
      toast({ title: "Claim sent", description: "The club will review it and link this player to you." });
      onOpenChange(false);
      onSubmitted?.();
    } catch {
      toast({ title: "Could not send the claim", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Claim {player.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Claiming connects this permanent record to your account so the photos, cards and milestones
          stay with your family. Club staff review every claim.
        </p>

        <div>
          <label className={LABEL} htmlFor="claim-relationship">
            How are you connected?
          </label>
          <select
            id="claim-relationship"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className={INPUT}
          >
            {RELATIONSHIPS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL} htmlFor="claim-message">
            Anything we should know?
          </label>
          <textarea
            id="claim-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className={INPUT}
            placeholder="Team, season, or a note for the coaches"
          />
        </div>

        <button type="button" onClick={submit} disabled={saving} className={BTN.primary}>
          {saving ? "Sending" : "Send claim for review"}
        </button>
      </DialogContent>
    </Dialog>
  );
}