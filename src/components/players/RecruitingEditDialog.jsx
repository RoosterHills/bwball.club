import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";
import { METRIC_BY_KEY } from "@/lib/stats";
import { RECRUITING_FIELDS, RECRUITING_TEXT } from "@/lib/playerFields";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const TEXT_FIELDS = [
  ...RECRUITING_TEXT.filter((field) => !field.clubManaged),
  { key: "video_links", label: "Video links", hint: "One per line: Label | https://..." },
  { key: "social_links", label: "Social links", hint: "One per line: Label | https://..." },
];

const METRICS = Object.values(METRIC_BY_KEY);
const toKeys = (value) =>
  String(value || "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);

export default function RecruitingEditDialog({ open, onOpenChange, player, photos = [], onSaved }) {
  const { toast } = useToast();
  const [changes, setChanges] = useState({});
  const [favorites, setFavorites] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setChanges({});
    setFavorites(toKeys(player?.favorite_stats));
  }, [open, player?.id]);

  const value = (key) => changes[key] ?? player?.[key] ?? "";
  const set = (key, next) => setChanges((current) => ({ ...current, [key]: next }));

  const toggleFavorite = (key) =>
    setFavorites((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key].slice(0, 15)
    );

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...changes, favorite_stats: favorites.join(",") };
      const response = await base44.functions.invoke("updatePlayerProfile", {
        player_id: player.id,
        changes: payload,
      });
      if (response?.data?.error) throw new Error(response.data.error);
      toast({ title: "Profile saved", description: "Your changes are live on the player profile." });
      onOpenChange(false);
      onSaved?.(response?.data?.player);
    } catch {
      toast({
        title: "Could not save the profile",
        description: "Only approved owners and club staff can edit this profile.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const photoChoices = photos.filter((photo) => photo.image);
  const currentPhoto = changes.profile_photo ?? player?.profile_photo ?? player?.photo ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Edit {player?.name}</DialogTitle>
        </DialogHeader>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Owners control the profile, recruiting details, photos and card settings. Imported
          statistics are system generated and never editable here.
        </p>

        {photoChoices.length ? (
          <div>
            <span className={LABEL}>Profile photo</span>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {photoChoices.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => set("profile_photo", photo.image)}
                  className={cn(
                    "relative aspect-square overflow-hidden border transition-colors",
                    currentPhoto === photo.image ? "border-accent" : "border-border hover:border-accent/60"
                  )}
                  title={photo.title}
                >
                  <Image
                    src={photo.image}
                    alt={photo.title || "Tagged photo"}
                    fittingType="fill"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
              Chosen from photos already tagged to this athlete
            </p>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {RECRUITING_FIELDS.filter((field) => !field.clubManaged).map((field) => (
            <div key={field.key}>
              <label className={LABEL} htmlFor={`rec-${field.key}`}>
                {field.label}
              </label>
              {field.type === "select" ? (
                <select
                  id={`rec-${field.key}`}
                  value={value(field.key)}
                  onChange={(event) => set(field.key, event.target.value)}
                  className={INPUT}
                >
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`rec-${field.key}`}
                  value={value(field.key)}
                  onChange={(event) => set(field.key, event.target.value)}
                  placeholder={field.placeholder}
                  className={INPUT}
                />
              )}
            </div>
          ))}
        </div>

        {TEXT_FIELDS.map((field) => (
          <div key={field.key}>
            <label className={LABEL} htmlFor={`rec-${field.key}`}>
              {field.label}
            </label>
            <textarea
              id={`rec-${field.key}`}
              value={value(field.key)}
              onChange={(event) => set(field.key, event.target.value)}
              rows={field.key === "bio" ? 4 : 2}
              className={INPUT}
              placeholder={field.hint || ""}
            />
          </div>
        ))}

        <div>
          <span className={LABEL}>Favorite statistics</span>
          <p className="mb-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
            {favorites.length} selected · choose 5 to 15 for cards and profile headers
          </p>
          <div className="max-h-44 overflow-y-auto border border-border p-2">
            <div className="flex flex-wrap gap-1.5">
              {METRICS.map((metric) => {
                const active = favorites.includes(metric.key);
                return (
                  <button
                    key={metric.key}
                    type="button"
                    onClick={() => toggleFavorite(metric.key)}
                    className={cn(
                      "border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors",
                      active
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border text-foreground/60 hover:border-accent hover:text-accent"
                    )}
                  >
                    {metric.short || metric.label || metric.key}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button type="button" onClick={save} disabled={saving} className={BTN.primary}>
          {saving ? "Saving" : "Save profile"}
        </button>
      </DialogContent>
    </Dialog>
  );
}