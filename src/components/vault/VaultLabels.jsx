import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import {
  applyStatLabelOverrides,
  categoryFor,
  METRICS,
  metricLabel,
  shortFor,
  STAT_CATEGORIES,
} from "@/lib/stats";
import { refreshStatLabels } from "@/hooks/useStatLabels";
import { BTN, CARD, INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const BASEBALL = METRICS.filter((metric) => metric.sport === "baseball");

// Every statistic the club imports, named the way the club wants it read. The
// catalog already matches GameChanger's own headers; this is the override.
export default function VaultLabels() {
  const [overrides, setOverrides] = useState([]);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");

  const load = async () => {
    const rows = await base44.entities.StatLabel.list("-created_date", 500).catch(() => []);
    const list = Array.isArray(rows) ? rows : rows?.items || [];
    setOverrides(list);
    applyStatLabelOverrides(list);
    return list;
  };

  useEffect(() => {
    load();
  }, []);

  const overrideFor = (key) => overrides.find((row) => row.key === key);

  const edit = (metric, field, value) =>
    setDraft((prev) => ({
      ...prev,
      [metric.key]: {
        label: prev[metric.key]?.label ?? metricLabel(metric.key),
        short: prev[metric.key]?.short ?? shortFor(metric.key),
        [field]: value,
      },
    }));

  const clearDraft = (key) =>
    setDraft((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const save = async (metric) => {
    const entry = draft[metric.key];
    if (!entry) return;
    setBusy(metric.key);
    const payload = {
      key: metric.key,
      label: entry.label.trim() || metric.label,
      short: entry.short.trim() || metric.short,
    };
    try {
      const existing = overrideFor(metric.key);
      if (existing) await base44.entities.StatLabel.update(existing.id, payload);
      else await base44.entities.StatLabel.create(payload);
      await load();
      refreshStatLabels();
      clearDraft(metric.key);
    } finally {
      setBusy("");
    }
  };

  const reset = async (metric) => {
    const existing = overrideFor(metric.key);
    if (!existing) return;
    setBusy(metric.key);
    try {
      await base44.entities.StatLabel.delete(existing.id);
      await load();
      refreshStatLabels();
      clearDraft(metric.key);
    } finally {
      setBusy("");
    }
  };

  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return STAT_CATEGORIES.map((category) => ({
      ...category,
      metrics: BASEBALL.filter((metric) => categoryFor(metric.key) === category.key).filter(
        (metric) =>
          !term ||
          metric.key.toLowerCase().includes(term) ||
          metricLabel(metric.key).toLowerCase().includes(term) ||
          shortFor(metric.key).toLowerCase().includes(term)
      ),
    })).filter((group) => group.metrics.length);
  }, [search, overrides]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-accent">Stat labels</p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            These are the names printed on profiles, cards, record books and leaderboards. The club
            catalog already matches GameChanger&apos;s own headings; rename anything here and every
            page follows, including statistics already in the vault.
          </p>
        </div>
        <input
          className={cn(INPUT, "max-w-[240px]")}
          placeholder="Search statistics"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {overrides.length ? (
        <p className="text-xs text-muted-foreground">
          {overrides.length} renamed statistic{overrides.length === 1 ? "" : "s"} in this club.
        </p>
      ) : null}

      {groups.map((group) => (
        <div key={group.key} className={CARD}>
          <div className="border-b border-border px-4 py-2.5">
            <p className="eyebrow text-muted-foreground">{group.label}</p>
          </div>
          <div className="divide-y divide-border">
            {group.metrics.map((metric) => {
              const override = overrideFor(metric.key);
              const entry = draft[metric.key];
              return (
                <div key={metric.key} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                  <input
                    className={cn(INPUT, "w-24 px-2 py-1.5 text-center font-mono text-xs")}
                    value={entry?.short ?? shortFor(metric.key)}
                    onChange={(event) => edit(metric, "short", event.target.value)}
                    aria-label={`${metric.key} abbreviation`}
                  />
                  <input
                    className={cn(INPUT, "min-w-[180px] flex-1 px-2 py-1.5 text-sm")}
                    value={entry?.label ?? metricLabel(metric.key)}
                    onChange={(event) => edit(metric, "label", event.target.value)}
                    aria-label={`${metric.key} name`}
                  />
                  <span className="hidden w-24 shrink-0 text-right font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground/50 sm:block">
                    {metric.key}
                  </span>
                  {override ? <span className="eyebrow text-accent">Custom</span> : null}
                  <button
                    type="button"
                    className={cn(BTN.small, !entry && "pointer-events-none opacity-30")}
                    onClick={() => save(metric)}
                    disabled={!entry || busy === metric.key}
                  >
                    {busy === metric.key ? "Saving" : "Save"}
                  </button>
                  {override ? (
                    <button
                      type="button"
                      className={BTN.small}
                      onClick={() => reset(metric)}
                      disabled={busy === metric.key}
                    >
                      Reset
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}