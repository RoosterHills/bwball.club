import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useCollection } from "@/hooks/useSiteData";
import { fmtDate } from "@/lib/format";
import { INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";
import StatRowEditor from "./statEdit/StatRowEditor";

const ACTION_LABEL = {
  correct: "Corrected",
  remove: "Removed",
  move: "Moved",
  merge: "Merged",
};

// The club's correction desk: find the imported row, fix the number, and leave a
// record of what changed. Career totals, leaderboards, records and every card on
// the shelf rebuild from the same rows, so nothing downstream keeps a wrong number.
export default function StatCorrections() {
  const { items: stats, loading, reload } = useCollection("PlayerStat", "-created_date");
  const { items: corrections, reload: reloadCorrections } = useCollection("StatCorrection", "-created_date");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const matches = useMemo(() => {
    const text = query.trim().toLowerCase();
    const list = text
      ? stats.filter((row) =>
          [row.player_name, row.season, row.team_name, row.level, row.source]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(text))
        )
      : stats;
    return list.slice(0, 60);
  }, [stats, query]);

  const selected = matches.find((row) => row.id === selectedId) || matches[0] || null;

  return (
    <div className="space-y-5">
      <div className="border border-border bg-card px-4 py-3">
        <p className="eyebrow text-accent">Correction desk</p>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Imported data is not always right. Correct a value, remove one that never happened, move a
          season to the athlete it belongs to, or fold a duplicate row into the one you keep. The
          original import stays on the record, and every change is logged with a reason.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="border border-border bg-card">
          <div className="border-b border-border/70 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search athlete, season, team"
                className={cn(INPUT, "pl-8")}
              />
            </div>
            <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {loading ? "Loading" : `${matches.length} season rows`}
            </p>
          </div>

          <div className="max-h-[52vh] overflow-y-auto">
            {matches.length ? (
              matches.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  className={cn(
                    "flex w-full items-baseline justify-between gap-2 border-b border-border/60 px-3 py-2 text-left transition-colors last:border-0",
                    selected?.id === row.id ? "bg-accent/10" : "hover:bg-secondary/40"
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{row.player_name || "Athlete"}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                      {[row.season, row.team_name].filter(Boolean).join(" · ") || "Season row"}
                    </span>
                  </span>
                  {row.corrected ? (
                    <span className="shrink-0 text-[9px] uppercase tracking-[0.1em] text-accent">fixed</span>
                  ) : null}
                </button>
              ))
            ) : (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                No season rows match that search.
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          {selected ? (
            <StatRowEditor
              key={selected.id}
              stat={selected}
              rows={stats}
              onDone={() => {
                reload();
                reloadCorrections();
              }}
            />
          ) : (
            <p className="border border-dashed border-border bg-card/50 px-5 py-10 text-center text-sm text-muted-foreground">
              Pick a season row to correct.
            </p>
          )}

          <div className="border border-border bg-card">
            <div className="border-b border-border/70 px-4 py-3">
              <h3 className="display text-lg leading-none">Correction history</h3>
              <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                Every change, who made it, and why
              </p>
            </div>
            {corrections.length ? (
              <ul className="max-h-[42vh] divide-y divide-border/60 overflow-y-auto">
                {corrections.slice(0, 40).map((entry) => (
                  <li key={entry.id} className="px-4 py-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-xs font-semibold">
                        {entry.player_name || "Athlete"}
                        {entry.metric_label ? ` · ${entry.metric_label}` : ""}
                      </p>
                      <span className="num shrink-0 text-[10px] text-muted-foreground">
                        {fmtDate(entry.created_date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">{ACTION_LABEL[entry.action] || "Corrected"}</span>{" "}
                      {entry.action === "remove"
                        ? `removed ${entry.previous_value || "the value"}`
                        : `${entry.previous_value || "blank"} → ${entry.new_value || "blank"}`}
                      {entry.season ? ` · ${entry.season}` : ""}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground/80">
                      {entry.reason}
                      {entry.corrected_by_name ? ` · ${entry.corrected_by_name}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">
                No corrections yet. Every change made here appears in this list.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}