import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { EmptyBlock } from "@/components/site/Loading";
import { BTN } from "@/lib/styles";

const SOURCE_LABEL = {
  gamechanger: "GameChanger",
  csv: "CSV file",
  excel: "Excel file",
  tourney_machine: "Tourney Machine",
  maxpreps: "MaxPreps",
  perfect_game: "Perfect Game",
  other: "Other source",
};

export default function ImportHistory({ imports = [], loading, onRolledBack }) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState(null);

  const rollback = async (record) => {
    if (!window.confirm("Roll back this import? Statistics it created are removed and replaced rows are restored.")) {
      return;
    }
    setBusyId(record.id);
    try {
      const created = JSON.parse(record.created_ids || "[]");
      const previous = JSON.parse(record.previous || "[]");
      await Promise.all(created.map((id) => base44.entities.PlayerStat.delete(id).catch(() => null)));
      if (previous.length) {
        await base44.entities.PlayerStat.bulkUpdate(
          previous.map((item) => ({
            id: item.id,
            metrics: item.metrics || "",
            games: item.games || 0,
            source: item.source || "",
            ...(item.fields ? { fields: item.fields } : {}),
            ...(item.raw ? { raw: item.raw } : {}),
            ...(item.categories ? { categories: item.categories } : {}),
          }))
        );
      }
      await base44.entities.StatImport.update(record.id, { status: "rolled_back" });
      toast({ title: "Import rolled back" });
      onRolledBack?.();
    } catch {
      toast({ title: "Could not roll back", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <p className="text-xs text-muted-foreground">Loading import history…</p>;
  }

  if (!imports.length) {
    return <EmptyBlock>No imports yet. Every commit is recorded here with rollback available.</EmptyBlock>;
  }

  return (
    <div className="space-y-2">
      {imports.map((record) => (
        <div key={record.id} className="flex flex-wrap items-center gap-3 border border-border bg-card p-3.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">
              {record.label || record.filename || SOURCE_LABEL[record.source] || "Import"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {[
                SOURCE_LABEL[record.source] || record.source,
                record.season,
                new Date(record.created_date).toLocaleDateString(),
                record.imported_by_email,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="num mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
              {record.rows_added || 0} added · {record.rows_updated || 0} updated ·{" "}
              {record.rows_skipped || 0} skipped
              {record.errors ? ` · ${record.errors.split("\n").length} errors` : ""}
            </p>
          </div>
          <span className="eyebrow text-muted-foreground/70">{record.status?.replace(/_/g, " ")}</span>
          {record.status === "committed" ? (
            <button
              type="button"
              onClick={() => rollback(record)}
              disabled={busyId === record.id}
              className={BTN.ghost}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Roll back
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}