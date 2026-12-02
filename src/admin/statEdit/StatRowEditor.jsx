import { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, MoveRight, Save, Trash2 } from "lucide-react";
import { useCollection } from "@/hooks/useSiteData";
import { useToast } from "@/components/ui/use-toast";
import { statEntries } from "@/lib/stats";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

// One imported season row, opened for correction. Every action asks for a reason
// first, because a correction without a reason is indistinguishable from a mistake.
export default function StatRowEditor({ stat, rows = [], onDone }) {
  const { items: players } = useCollection("Player", "sort_order");
  const { toast } = useToast();
  const [reason, setReason] = useState("");
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState("");
  const [moveTo, setMoveTo] = useState("");
  const [mergeTo, setMergeTo] = useState("");

  const entries = useMemo(() => statEntries(stat), [stat]);
  const history = useMemo(() => {
    const list = parseJson(stat.corrected_fields, []);
    return Array.isArray(list) ? list : [];
  }, [stat.corrected_fields]);

  const merges = useMemo(
    () => rows.filter((row) => row.id !== stat.id && row.player === stat.player),
    [rows, stat.id, stat.player]
  );

  const run = async (kind, payload) => {
    if (!reason.trim()) {
      toast({
        title: "Add a reason first",
        description: "Every correction keeps the reason it was made for.",
        variant: "destructive",
      });
      return;
    }
    setBusy(kind);
    try {
      await base44.functions.invoke("correctStat", {
        ...payload,
        reason: reason.trim(),
      });
      setReason("");
      setDraft({});
      toast({ title: "Correction recorded", description: "The change and its reason are in the audit history." });
      onDone?.();
    } catch (error) {
      toast({
        title: "That change didn't save",
        description: error?.response?.data?.error || "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="border border-border bg-card">
      <div className="border-b border-border/70 px-4 py-3">
        <p className="eyebrow text-accent">Editing</p>
        <p className="mt-1 text-sm font-semibold leading-tight">{stat.player_name || "Athlete"}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {[stat.season, stat.team_name, stat.source].filter(Boolean).join(" · ") || "Season row"}
          {stat.corrected ? " · corrected" : ""}
        </p>
      </div>

      <div className="px-4 py-3">
        <label className="block">
          <span className={LABEL}>Why is this being changed?</span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Official scorebook correction"
            className={cn(INPUT, "mt-1.5")}
          />
        </label>
      </div>

      <div className="max-h-[46vh] overflow-y-auto border-t border-border/70">
        {entries.length ? (
          entries.map((entry) => {
            const value = draft[entry.key] ?? entry.value;
            const changed = value !== entry.value;
            return (
              <div
                key={entry.key}
                className="flex flex-wrap items-center gap-2 border-b border-border/60 px-4 py-2 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {entry.short || entry.label}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground/80">{entry.label}</p>
                </div>
                <input
                  value={value}
                  onChange={(event) => setDraft((current) => ({ ...current, [entry.key]: event.target.value }))}
                  aria-label={`${entry.label} value`}
                  className={cn(INPUT, "num w-24 px-2 py-1 text-right text-xs")}
                />
                <button
                  type="button"
                  disabled={Boolean(busy) || !changed}
                  onClick={() =>
                    run("correct", {
                      action: "correct",
                      stat_id: stat.id,
                      key: entry.key,
                      label: entry.label,
                      value,
                    })
                  }
                  aria-label={`Save ${entry.label}`}
                  className={cn(BTN.ghost, "px-2 py-1 text-[9px]")}
                >
                  {busy === "correct" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    run("remove", {
                      action: "remove",
                      stat_id: stat.id,
                      key: entry.key,
                      label: entry.label,
                    })
                  }
                  aria-label={`Remove ${entry.label}`}
                  className="p-1.5 text-foreground/45 transition-colors hover:text-destructive disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        ) : (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">
            This row has no statistics left. Merge it away or leave it out.
          </p>
        )}
      </div>

      <div className="grid gap-3 border-t border-border/70 px-4 py-3 sm:grid-cols-2">
        <div>
          <p className={LABEL}>Move this season to another athlete</p>
          <div className="mt-1.5 flex gap-1.5">
            <select value={moveTo} onChange={(event) => setMoveTo(event.target.value)} className={cn(INPUT, "min-w-0 flex-1")}>
              <option value="">Choose athlete</option>
              {players
                .filter((player) => player.id !== stat.player)
                .map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!moveTo || Boolean(busy)}
              onClick={() =>
                run("move", { action: "move", stat_id: stat.id, target_player_id: moveTo })
              }
              className={cn(BTN.ghost, "shrink-0 px-2 py-1 text-[9px]")}
            >
              {busy === "move" ? <Loader2 className="h-3 w-3 animate-spin" /> : <MoveRight className="h-3 w-3" />}
            </button>
          </div>
        </div>

        <div>
          <p className={LABEL}>Merge a duplicate row into this one</p>
          <div className="mt-1.5 flex gap-1.5">
            <select value={mergeTo} onChange={(event) => setMergeTo(event.target.value)} className={cn(INPUT, "min-w-0 flex-1")}>
              <option value="">Choose row</option>
              {merges.map((row) => (
                <option key={row.id} value={row.id}>
                  {[row.season, row.team_name].filter(Boolean).join(" · ") || "Season row"}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!mergeTo || Boolean(busy)}
              onClick={() =>
                run("merge", { action: "merge", stat_id: mergeTo, target_stat_id: stat.id })
              }
              className={cn(BTN.ghost, "shrink-0 px-2 py-1 text-[9px]")}
            >
              {busy === "merge" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
            </button>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            The chosen row is folded into this one and removed. Nothing it holds is lost.
          </p>
        </div>
      </div>

      {history.length ? (
        <div className="border-t border-border/70 px-4 py-3">
          <p className={LABEL}>Corrections on this row</p>
          <ul className="mt-2 space-y-1.5">
            {history.slice(-4).reverse().map((item, index) => (
              <li key={`${item.key}-${index}`} className="text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{item.label || item.key}</span>{" "}
                {item.action === "remove"
                  ? `removed (was ${item.original || "blank"})`
                  : `${item.original || "blank"} → ${item.corrected || "blank"}`}
                {item.reason ? ` · ${item.reason}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}