import { useMemo, useState } from "react";
import PageHeader from "@/components/site/PageHeader";
import MemberNotice from "@/components/membership/MemberNotice";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import LeaderBoard from "@/components/records/LeaderBoard";
import RecordBook from "@/components/records/RecordBook";
import StatScopeBar from "@/components/stats/StatScopeBar";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { buildLeaderboards } from "@/lib/leaderboards";
import { singleSeasonRecords } from "@/lib/records";
import { applyScope, defaultScopeFor, scopeLabel } from "@/lib/statScope";
import { STAT_CATEGORIES } from "@/lib/stats";
import { STAGES, stageOf } from "@/lib/playerStatus";
import { cn } from "@/lib/utils";

const VIEWS = [
  {
    key: "career",
    label: "Career leaders",
    blurb:
      "Every season in scope added together for each athlete. Nothing is combined across levels until you ask for it: pick a level, a season or a team to narrow the book.",
  },
  {
    key: "single",
    label: "Single-season records",
    blurb: "The best individual season ever recorded inside the current scope, category by category.",
  },
];

export default function Records() {
  const { isApproved, status } = useMembership();
  const { items: stats, loading } = useCollection("PlayerStat", "-created_date");
  const { items: players } = useCollection("Player", "sort_order");
  const { teams, sports } = useSiteData();
  const [view, setView] = useState("career");
  const [category, setCategory] = useState("");
  const [stage, setStage] = useState("all");
  const [scope, setScope] = useState(null);

  const sportName = (id) => sports.find((sport) => sport.id === id)?.name || "";
  const teamName = (id) => teams.find((team) => team.id === id)?.name || "";

  // Opens on one level at a time; every level together is an explicit choice.
  const defaultScope = useMemo(() => defaultScopeFor(stats), [stats]);
  const activeScope = scope || defaultScope;
  const scoped = useMemo(
    () => applyScope(stats, activeScope, sportName),
    [stats, activeScope, sports]
  );

  // Every athlete stays in the record book forever; the stage only decides which
  // leader they are shown as.
  const stageById = useMemo(
    () => new Map(players.map((player) => [player.id, stageOf(player)])),
    [players]
  );
  const staged = useMemo(
    () =>
      stage === "all"
        ? scoped
        : scoped.filter((stat) => (stageById.get(stat.player) || "active") === stage),
    [scoped, stage, stageById]
  );

  const boards = useMemo(
    () => (view === "single" ? [] : buildLeaderboards(staged, 10)),
    [staged, view]
  );
  const records = useMemo(
    () => (view === "single" ? singleSeasonRecords(staged) : []),
    [staged, view]
  );

  const categories = useMemo(() => {
    const source = view === "single" ? records : boards;
    return STAT_CATEGORIES.filter((item) => source.some((entry) => entry.category === item.key));
  }, [boards, records, view]);

  const activeCategory = categories.some((item) => item.key === category)
    ? category
    : categories[0]?.key || "";

  const shownBoards = boards.filter((board) => board.category === activeCategory);
  const shownRecords = records.filter((record) => record.category === activeCategory);
  const current = VIEWS.find((item) => item.key === view) || VIEWS[0];
  const scopeText = scopeLabel(activeScope, {
    teamLabel: activeScope.team ? teamName(activeScope.team) || activeScope.team : "",
  });

  if (!isApproved) return <MemberNotice status={status} />;

  return (
    <div>
      <PageHeader
        art="baseball"
        eyebrow="Record book"
        title="Club records"
        intro="Career leaders, season leaders and the best single seasons at BWBall Club, kept separate by program, level, season and team. Built from the Stats Vault and open to every family in the club."
      />

      <div className="shell py-8 sm:py-10">
        <StatScopeBar
          stats={stats}
          scope={activeScope}
          onChange={setScope}
          sportName={sportName}
          teamName={teamName}
        />

        <div className="mt-5 flex flex-wrap gap-2 border-b border-border pb-3">
          {[{ key: "all", label: "All players" }, ...STAGES].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStage(item.key)}
              className={cn(
                "border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                stage === item.key
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border text-foreground/70 hover:border-accent hover:text-accent"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2 border-b border-border pb-3">
          {VIEWS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              className={cn(
                "border px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                view === item.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground/70 hover:border-accent hover:text-accent"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{current.blurb}</p>

        {loading ? (
          <LoadingBlock label="Reading the record book" />
        ) : !categories.length ? (
          <div className="mt-6">
            <EmptyBlock sport="baseball">
              No records in this view yet. Widen the scope, or import a season into the Stats Vault and
              the record book fills in automatically.
            </EmptyBlock>
          </div>
        ) : (
          <>
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setCategory(item.key)}
                  className={cn(
                    "border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    activeCategory === item.key
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-foreground/70 hover:border-accent hover:text-accent"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {view === "single"
                ? shownRecords.map((record) => <RecordBook key={record.key} record={record} />)
                : shownBoards.map((board) => (
                    <LeaderBoard key={board.key} board={board} note={scopeText} />
                  ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}