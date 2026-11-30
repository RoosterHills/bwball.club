import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";
import { BTN, LABEL } from "@/lib/styles";
import { CARD_STYLE_LIST, defaultStyleFor } from "@/lib/cardStyles";
import { splitLines, statLine } from "@/lib/legacy";
import { cn } from "@/lib/utils";
import TradingCardView from "./TradingCardView";

const ACCENTS = [
  { label: "Style default", value: "" },
  { label: "Athletic gold", value: "#c2932f" },
  { label: "Eagle red", value: "#b23a2f" },
  { label: "Field blue", value: "#2f6f9f" },
  { label: "Turf green", value: "#3f7d4f" },
  { label: "Silver", value: "#b9c2ca" },
];

export default function CardStudio({
  open,
  onOpenChange,
  player,
  teamLabel,
  sport,
  photos = [],
  latestStat,
  featuredLine = "",
  onCreated,
}) {
  const { toast } = useToast();
  const [style, setStyle] = useState(defaultStyleFor(sport?.slug));
  const [accent, setAccent] = useState("");
  const [photoId, setPhotoId] = useState(player.card_photo || photos[0]?.image || player.photo || "");
  const [saving, setSaving] = useState(false);

  const photo = photos.find((p) => p.image === photoId) || null;
  const honors =
    splitLines(player.awards)[0] || splitLines(player.achievements)[0] || player.positions || "";

  const draft = {
    player_name: player.name,
    style,
    image: photoId,
    team_name: teamLabel,
    positions: player.positions,
    jersey_number: player.jersey_number,
    accent_color: accent,
    stats_snapshot: featuredLine || (latestStat ? statLine(latestStat.metrics) : ""),
    honors,
    edition: `${new Date().getFullYear()} Club Edition`,
  };

  const create = async () => {
    setSaving(true);
    try {
      await base44.entities.TradingCard.create({
        ...draft,
        player: player.id,
        media: photo?.media || "",
        team: player.team || "",
        sport: player.sport || "",
        season: latestStat?.season || player.season || "",
      });
      toast({ title: "Card created", description: `${player.name} · ${draft.edition}` });
      onOpenChange(false);
      onCreated?.();
    } catch {
      toast({ title: "Could not create the card", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Card studio</DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
          <div>
            <TradingCardView card={draft} />
          </div>

          <div className="space-y-5">
            <div>
              <p className={LABEL}>Card front</p>
              {photos.length ? (
                <div className="grid grid-cols-4 gap-2">
                  {photos.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPhotoId(p.image)}
                      className={cn(
                        "overflow-hidden border transition-colors",
                        photoId === p.image ? "border-accent" : "border-border hover:border-accent/60"
                      )}
                      title={p.title}
                    >
                      <span className="block aspect-square overflow-hidden bg-secondary">
                        <Image src={p.image} alt={p.title} fittingType="fill" className="h-full w-full object-cover" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  No tagged photos yet. Photos connected to this player appear here as card options.
                </p>
              )}
            </div>

            <div>
              <p className={LABEL}>Card style</p>
              <div className="grid grid-cols-2 gap-2">
                {CARD_STYLE_LIST.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setStyle(option.key)}
                    className={cn(
                      "border px-3 py-2 text-left transition-colors",
                      style === option.key
                        ? "border-accent bg-accent/10"
                        : "border-border hover:border-accent/60"
                    )}
                  >
                    <span className="block text-xs font-semibold">{option.label}</span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">{option.note}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className={LABEL}>Accent color</p>
              <div className="flex flex-wrap gap-2">
                {ACCENTS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setAccent(option.value)}
                    title={option.label}
                    aria-label={option.label}
                    className={cn(
                      "h-7 w-7 border-2 transition-colors",
                      accent === option.value ? "border-accent" : "border-border hover:border-accent/60"
                    )}
                    style={{
                      background: option.value || "linear-gradient(135deg, #1c1c1c, #4a4a4a)",
                    }}
                  />
                ))}
              </div>
            </div>

            <button type="button" onClick={create} disabled={saving} className={BTN.primary}>
              {saving ? "Creating card" : "Create this card"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}