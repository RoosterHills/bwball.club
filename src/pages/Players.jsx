import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import PlayerArchiveCard from "@/components/players/PlayerArchiveCard";
import MemberNotice from "@/components/membership/MemberNotice";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "active", label: "Active" },
  { value: "prospect", label: "Prospects" },
  { value: "alumni", label: "Alumni" },
];

export default function Players() {
  const { isApproved, status } = useMembership();
  const { items: players, loading } = useCollection("Player", "sort_order");
  const { teams, sports } = useSiteData();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [teamId, setTeamId] = useState("all");

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return players.filter((player) => {
      if (player.active === false) return false;
      if (term && !String(player.name || "").toLowerCase().includes(term)) return false;
      if (teamId !== "all" && player.team !== teamId) return false;
      if (statusFilter === "alumni") {
        if (!["alumni", "graduated"].includes(player.status)) return false;
      } else if (statusFilter !== "all" && player.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [players, query, statusFilter, teamId]);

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
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={cn(
                "border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                statusFilter === filter.value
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
        ) : shown.length ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((player) => (
              <PlayerArchiveCard
                key={player.id}
                player={player}
                team={teams.find((t) => t.id === player.team)}
                sport={sports.find((s) => s.id === player.sport)}
              />
            ))}
          </div>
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