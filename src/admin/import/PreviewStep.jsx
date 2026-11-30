import { INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const STATUS_STYLE = {
  matched: "border-accent/40 bg-accent/10 text-accent",
  ambiguous: "border-primary/30 bg-primary/5 text-foreground",
  missing: "border-destructive/40 bg-destructive/5 text-destructive",
};

const STATUS_LABEL = {
  matched: "Matched",
  ambiguous: "Pick player",
  missing: "No profile",
};

export default function PreviewStep({
  rows,
  players,
  onAssign,
  onCreateProspect,
  onBack,
  onCommit,
  busy,
}) {
  const counts = rows.reduce(
    (acc, row) => {
      if (row.player) acc.matched += 1;
      else if (row.createProspect) acc.creating += 1;
      else acc.unmatched += 1;
      return acc;
    },
    { matched: 0, creating: 0, unmatched: 0 }
  );

  return (
    <div className="border border-border bg-card p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="display text-xl">Preview the import</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {counts.matched} matched · {counts.creating} new prospects · {counts.unmatched} left out
          </p>
        </div>
        <button type="button" onClick={onBack} className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent">
          Back to mapping
        </button>
      </div>

      <div className="mt-4 max-h-[420px] overflow-auto border border-border/60">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-secondary/60">
            <tr className="border-b border-border">
              <th className={cn(LABEL, "px-3 py-2")}>Name in file</th>
              <th className={cn(LABEL, "px-3 py-2")}>Season</th>
              <th className={cn(LABEL, "px-3 py-2")}>Match</th>
              <th className={cn(LABEL, "px-3 py-2")}>Player profile</th>
              <th className={cn(LABEL, "px-3 py-2")}>New</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.index} className="border-b border-border/60 last:border-0">
                <td className="px-3 py-2 font-medium">{row.name || "—"}</td>
                <td className="px-3 py-2 text-muted-foreground">{row.season || "—"}</td>
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      "rounded-[3px] border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em]",
                      STATUS_STYLE[row.status]
                    )}
                  >
                    {STATUS_LABEL[row.status]}
                  </span>
                </td>
                <td className="px-3 py-2">
                  {row.status === "ambiguous" ? (
                    <select
                      value={row.player?.id || ""}
                      onChange={(event) => onAssign(row.index, event.target.value)}
                      className={cn(INPUT, "py-1 text-xs")}
                      aria-label={`Choose player for ${row.name}`}
                    >
                      <option value="">Choose…</option>
                      {row.candidates.map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.name}
                        </option>
                      ))}
                    </select>
                  ) : row.player ? (
                    <span>{row.player.name}</span>
                  ) : (
                    <select
                      value=""
                      onChange={(event) => onAssign(row.index, event.target.value)}
                      className={cn(INPUT, "py-1 text-xs")}
                      aria-label={`Assign player for ${row.name}`}
                    >
                      <option value="">Assign existing…</option>
                      {players.map((player) => (
                        <option key={player.id} value={player.id}>
                          {player.name}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="px-3 py-2">
                  {row.status === "missing" && !row.player ? (
                    <input
                      type="checkbox"
                      checked={!!row.createProspect}
                      onChange={(event) => onCreateProspect(row.index, event.target.checked)}
                      className="h-4 w-4 accent-[hsl(var(--accent))]"
                      aria-label={`Create a prospect profile for ${row.name}`}
                    />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={onCommit}
        disabled={busy || counts.matched + counts.creating === 0}
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-[4px] bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-50"
      >
        {busy ? "Importing…" : `Commit import (${counts.matched + counts.creating} players)`}
      </button>
    </div>
  );
}