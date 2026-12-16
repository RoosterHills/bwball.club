import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import StatTip from "@/components/stats/StatTip";
import { buildCareer, formatStatLabel, STAT_CATEGORIES } from "@/lib/stats";
import { BTN, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const MIN = 5;
const MAX = 15;

export default function FavoriteStatsDialog({ open, onOpenChange, player, stats = [], onSaved }) {
  const { toast } = useToast();
  const career = buildCareer(stats);
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected(
      String(player?.favorite_stats || "")
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean)
    );
  }, [open, player]);

  const toggle = (key) => {
    setSelected((current) => {
      if (current.includes(key)) return current.filter((entry) => entry !== key);
      if (current.length >= MAX) return current;
      return [...current, key];
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const updated = await base44.entities.Player.update(player.id, {
        favorite_stats: selected.join(","),
      });
      toast({ title: "Featured statistics saved" });
      onSaved?.(updated);
      onOpenChange(false);
    } catch {
      toast({ title: "Could not save the featured statistics", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const groups = STAT_CATEGORIES.map((category) => ({
    ...category,
    entries: career.filter((entry) => entry.category === category.key),
  })).filter((group) => group.entries.length);

  const ready = selected.length >= MIN && selected.length <= MAX;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Featured statistics</DialogTitle>
        </DialogHeader>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Pick {MIN} to {MAX} numbers to lead this profile and print on the trading card. Everything
          else stays in the full history below.
        </p>

        {career.length ? (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.key}>
                <p className={LABEL}>{group.label}</p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {group.entries.map((entry) => {
                    const active = selected.includes(entry.key);
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onClick={() => toggle(entry.key)}
                        className={cn(
                          "flex items-baseline justify-between gap-2 border px-2.5 py-2 text-left transition-colors",
                          active ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
                        )}
                      >
                        <span className="min-w-0">
                          <span
                            className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                          >
                            <StatTip
                              statKey={entry.key}
                              mode="friendly"
                              className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                            >
                              {`${formatStatLabel(entry.key, "short")} · ${formatStatLabel(entry.key, "friendly")}`}
                            </StatTip>
                          </span>
                          <span className="num mt-0.5 block text-sm font-semibold leading-none">
                            {entry.formatted}
                          </span>
                        </span>
                        {active ? <span className="text-[9px] uppercase tracking-[0.1em] text-accent">On</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Import this player's statistics first, then choose what leads the profile.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {selected.length} selected · {MIN}–{MAX} required
          </p>
          <button type="button" onClick={save} disabled={saving || !ready} className={BTN.accent}>
            {saving ? "Saving" : "Save featured stats"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}