import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import VaultUpload from "@/components/vault/VaultUpload";
import VaultMatching from "@/components/vault/VaultMatching";
import VaultRecords from "@/components/vault/VaultRecords";
import VaultHealth from "@/components/vault/VaultHealth";
import VaultIdentity from "@/components/vault/VaultIdentity";
import VaultLabels from "@/components/vault/VaultLabels";
import ImportHistory from "@/admin/import/ImportHistory";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "vault", label: "Enter the Stats Vault" },
  { key: "identity", label: "Player identity" },
  { key: "records", label: "Records" },
  { key: "labels", label: "Stat labels" },
  { key: "health", label: "Vault health" },
  { key: "history", label: "Import history" },
];

export default function StatsVault() {
  const { teams } = useSiteData();
  const { items: players, reload: reloadPlayers } = useCollection("Player", "sort_order");
  const {
    items: imports,
    loading: importsLoading,
    reload: reloadImports,
  } = useCollection("StatImport", "-created_date");
  const { items: claims } = useCollection("PlayerClaim", "-created_date");
  const { items: tags } = useCollection("PlayerPhotoTag", "-created_date");

  const [stats, setStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [tab, setTab] = useState(() => {
    const key = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((item) => item.key === key) ? key : "vault";
  });
  const [session, setSession] = useState(null);
  const [summary, setSummary] = useState(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const records = await base44.entities.PlayerStat.list("-created_date", 1000);
      setStats(Array.isArray(records) ? records : records?.items || []);
    } catch {
      setStats([]);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const committed = (result) => {
    setSummary(result);
    setSession(null);
    loadStats();
    reloadImports();
    reloadPlayers();
  };

  const crumbs = [
    { label: "Command center", to: "/admin" },
    {
      label: "Stats Vault",
      onClick: () => {
        setSession(null);
        setTab("vault");
      },
    },
  ];
  const TAB_CRUMBS = {
    identity: "Merge athletes",
    records: "Records",
    labels: "Stat labels",
    health: "Vault health",
    history: "Import history",
  };
  if (session) crumbs.push({ label: "Match players" });
  else if (tab !== "vault") crumbs.push({ label: TAB_CRUMBS[tab] });

  return (
    <div className="shell py-8 sm:py-10">
      <AdminBreadcrumbs className="mb-6" items={crumbs} />

      <p className="eyebrow text-accent">Stats vault</p>
      <h1 className="display mt-2 text-4xl leading-none sm:text-5xl">Build player history</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Upload season data, match it to player records and keep every number the club has ever
        recorded. Season stats, career lines and all-time records are built from the vault itself.
      </p>

      {summary ? (
        <div className="mt-6 border border-accent/40 bg-accent/5 px-4 py-3 text-xs">
          Vaulted: {summary.added} season records added, {summary.updated} updated
          {summary.missing ? `, ${summary.missing} players arrived without statistics` : ""}
          {summary.duplicates ? `, ${summary.duplicates} duplicate matches combined` : ""}
          {summary.errors ? `, ${summary.errors} rows with problems` : ""}.
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2 border-b border-border pb-4">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
              tab === item.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-foreground/70 hover:border-accent hover:text-accent"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "vault" ? (
          session ? (
            <VaultMatching
              session={session}
              players={players}
              teams={teams}
              onBack={() => setSession(null)}
              onCommitted={committed}
            />
          ) : (
            <VaultUpload teams={teams} onReady={setSession} />
          )
        ) : null}

        {tab === "identity" ? (
          <VaultIdentity
            players={players}
            stats={stats}
            onMerged={() => {
              loadStats();
              reloadPlayers();
            }}
          />
        ) : null}

        {tab === "records" ? <VaultRecords stats={stats} loading={statsLoading} /> : null}

        {tab === "labels" ? <VaultLabels /> : null}

        {tab === "health" ? (
          <VaultHealth
            players={players}
            stats={stats}
            imports={imports}
            claims={claims}
            tags={tags}
          />
        ) : null}

        {tab === "history" ? (
          <ImportHistory imports={imports} loading={importsLoading} onRolledBack={reloadImports} />
        ) : null}
      </div>
    </div>
  );
}