import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import PlayerArchiveCard from "@/components/players/PlayerArchiveCard";
import MemberNotice from "@/components/membership/MemberNotice";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { INPUT } from "@/lib/styles";
import { STAGES, byStage, isYearbookListed, stageOf } from "@/lib/playerStatus";
import { filterVisiblePlayers } from "@/lib/playerVisibility";
import { cn } from "@/lib/utils";

const STAGE_FILTERS = [
  { value: "all", label: "Everyone" },
  ...STAGES.map((stage) => ({ value: stage.key, label: stage.label })),
];

export default function Players() {
  const { isApproved, isAdmin, isCoach, status } = useMembership();
  const { items: players, loading } = useCollection("Player", "sort_order");
  const { teams, sports } = useSiteData();
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [teamId, setTeamId] = useState("all");
  const isStaff = isAdmin || isCoach;

  // Active players lead every listing, then retired, then alumni.
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return filterVisiblePlayers(players, { isStaff })
      .filter((player) => {
        if (!isYearbookListed(player)) return false;
        if (term && !String(player.name || "").toLowerCase().includes(term)) return false;
        if (teamId !== "all" && player.team !== teamId) return false;
        if (stageFilter !== "all" && stageOf(player) !== stageFilter) return false;
        return true;
      })
      .sort(byStage);
  }, [players, query, stageFilter, teamId, isStaff]);

  const groups = useMemo(
    () =>
      STAGES.map((stage) => ({
        stage,
        rows: shown.filter((player) => stageOf(player) === stage.key),
      })).filter((group) => group.rows.length),
    [shown]
  );

  if (!isApproved) return <MemberNotice status={status} />;

  return (
    <div>
      <PageHeader
        art="club"
        eyebrow="Player legacy"
        title="The club record"
        intro="Every player who has worn a Big Walnut uniform keeps a permanent record here — teams, seasons, photos, statistics, milestones and trading cards. Records are never deleted; they grow."
      />

      <div className="shell py-8 sm:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search players"
              className={cn(INPUT, "pl-9")}
            />
          </div>
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className={cn(INPUT, "sm:w-56")}
            aria-label="Filter by team"
          >
            <option value="all">All teams</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {[team.age_group, team.name].filter(Boolean).join(" ")}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STAGE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStageFilter(filter.value)}
              className={cn(
                "border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                stageFilter === filter.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground/70 hover:border-accent hover:text-accent"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingBlock label="Loading player records" />
        ) : groups.length ? (
          groups.map((group) => (
            <section key={group.stage.key} className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
                <h2 className="display text-xl tracking-tight">{group.stage.label} players</h2>
                <span className="eyebrow text-muted-foreground/70">{group.rows.length}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                {group.stage.blurb}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {group.rows.map((player) => (
                  <PlayerArchiveCard
                    key={player.id}
                    player={player}
                    team={teams.find((t) => t.id === player.team)}
                    sport={sports.find((s) => s.id === player.sport)}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <div className="mt-6">
            <EmptyBlock sport="baseball">
              No player records in this view yet. Families can claim a player from any profile page.
            </EmptyBlock>
          </div>
        )}
      </div>
    </div>
  );
}