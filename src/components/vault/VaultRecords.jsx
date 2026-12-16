import { useMemo, useState } from "react";
import StatScopeBar from "@/components/stats/StatScopeBar";
import StatTip from "@/components/stats/StatTip";
import { EmptyBlock } from "@/components/site/Loading";
import { useSiteData } from "@/hooks/useSiteData";
import { buildLeaderboards, vaultTotals } from "@/lib/leaderboards";
import { CATEGORY_LABEL, formatStatLabel, STAT_CATEGORIES } from "@/lib/stats";
import { applyScope, defaultScopeFor, scopeLabel } from "@/lib/statScope";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ordinal = (index) => (index === 0 ? "1" : String(index + 1));

export default function VaultRecords({ stats = [], loading }) {
  const { teams, sports } = useSiteData();
  const [scope, setScope] = useState(null);
  const sportName = (id) => sports.find((sport) => sport.id === id)?.name || "";
  const teamName = (id) => teams.find((team) => team.id === id)?.name || "";

  // One level at a time by default; all levels together is an explicit pick.
  const defaultScope = useMemo(() => defaultScopeFor(stats), [stats]);
  const activeScope = scope || defaultScope;
  const scoped = useMemo(
    () => applyScope(stats, activeScope, sportName),
    [stats, activeScope, sports]
  );
  const boards = useMemo(() => buildLeaderboards(scoped), [scoped]);
  const totals = useMemo(() => vaultTotals(scoped), [scoped]);
  const categories = useMemo(
    () => STAT_CATEGORIES.filter((category) => boards.some((board) => board.category === category.key)),
    [boards]
  );
  const [picked, setPicked] = useState("");

  const active = categories.some((category) => category.key === picked)
    ? picked
    : categories[0]?.key || "";
  const shown = boards.filter((board) => board.category === active);

  if (loading) {
    return <p className="text-xs text-muted-foreground">Reading the vault…</p>;
  }

  if (!boards.length) {
    return (
      <EmptyBlock>
        No career records yet. Import a season and the leaderboards build themselves.
      </EmptyBlock>
    );
  }

  return (
    <div className="space-y-5">
      <StatScopeBar
        stats={stats}
        scope={activeScope}
        onChange={setScope}
        sportName={sportName}
        teamName={teamName}
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Players on record", totals.players],
          ["Seasons stored", totals.seasons],
          ["Stat records", totals.records],
          ["Values preserved", totals.fields],
        ].map(([term, value]) => (
          <div key={term} className={cn(CARD, "px-3 py-2.5")}>
            <dt className="eyebrow text-muted-foreground/70">{term}</dt>
            <dd className="num mt-1 text-xl font-semibold leading-none">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {categories.map((category) => (
          <button
            key={category.key}
            type="button"
            onClick={() => setPicked(category.key)}
            className={cn(
              "border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
              active === category.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-foreground/70 hover:border-accent hover:text-accent"
            )}
          >
            {category.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map((board) => (
          <div key={board.key} className={CARD}>
            <div className="flex items-baseline justify-between gap-3 border-b border-border/70 px-4 py-2.5">
              <h3 className="display text-base leading-none">
                <StatTip
                  statKey={board.key}
                  category={board.category}
                  mode="friendly"
                  className="display text-base font-normal leading-none normal-case tracking-normal"
                >
                  {formatStatLabel(board.key, "friendly", { category: board.category })}
                </StatTip>
              </h3>
              <span className="eyebrow text-muted-foreground/70">
                {board.lowerIsBetter ? "Lower is better" : "All-time"}
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <tbody>
                {board.entries.map((entry, index) => (
                  <tr key={entry.player} className="border-b border-border/50 last:border-0">
                    <td className="num w-8 px-3 py-1.5 text-[10px] text-muted-foreground/70">
                      {ordinal(index)}
                    </td>
                    <td className="px-1 py-1.5 font-medium">{entry.name}</td>
                    <td className="num px-3 py-1.5 text-right font-semibold">{entry.formatted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
        {CATEGORY_LABEL[active] || active} ·{" "}
        {scopeLabel(activeScope, {
          teamLabel: activeScope.team ? teamName(activeScope.team) || activeScope.team : "",
        })}{" "}
        ·
        built only from the seasons in scope
      </p>
    </div>
  );
}