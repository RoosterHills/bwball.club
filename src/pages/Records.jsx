import { useMemo, useState } from "react";
import PageHeader from "@/components/site/PageHeader";
import MemberNotice from "@/components/membership/MemberNotice";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import LeaderBoard from "@/components/records/LeaderBoard";
import RecordBook from "@/components/records/RecordBook";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { buildLeaderboards } from "@/lib/leaderboards";
import { singleSeasonRecords } from "@/lib/records";
import { STAT_CATEGORIES } from "@/lib/stats";
import { INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const VIEWS = [
  { key: "career", label: "Career leaders", blurb: "Every stored season added together, across all teams." },
  { key: "season", label: "Season leaders", blurb: "One season at a time, ranked by the numbers." },
  { key: "single", label: "Single-season records", blurb: "The best individual season ever recorded in each category." },
  { key: "team", label: "Team records", blurb: "Career numbers for one team, season by season." },
];

const uniq = (values) => Array.from(new Set(values.filter(Boolean))).sort();

export default function Records() {
  const { isApproved, status } = useMembership();
  const { items: stats, loading } = useCollection("PlayerStat", "-created_date");
  const [view, setView] = useState("career");
  const [category, setCategory] = useState("");
  const [season, setSeason] = useState("");
  const [teamName, setTeamName] = useState("");

  const seasons = useMemo(() => uniq(stats.map((stat) => stat.season)), [stats]);
  const teamNames = useMemo(() => uniq(stats.map((stat) => stat.team_name)), [stats]);
  const activeSeason = seasons.includes(season) ? season : seasons[0] || "";
  const activeTeam = teamNames.includes(teamName) ? teamName : teamNames[0] || "";

  const scoped = useMemo(() => {
    if (view === "season") return stats.filter((stat) => (stat.season || "") === activeSeason);
    if (view === "team") return stats.filter((stat) => (stat.team_name || "") === activeTeam);
    return stats;
  }, [stats, view, activeSeason, activeTeam]);

  const boards = useMemo(
    () => (view === "single" ? [] : buildLeaderboards(scoped, 10)),
    [scoped, view]
  );
  const records = useMemo(
    () => (view === "single" ? singleSeasonRecords(stats) : []),
    [stats, view]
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

  if (!isApproved) return <MemberNotice status={status} />;

  return (
    <div>
      <PageHeader
        art="baseball"
        eyebrow="Record book"
        title="Club records"
        intro="Career leaders, season leaders and the best single seasons ever recorded at BWBall Club. Built from the Stats Vault, open to every family in the club."
      />

      <div className="shell py-8 sm:py-10">
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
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

        {view === "season" || view === "team" ? (
          <div className="mt-4 max-w-xs">
            <label className="block">
              <span className="eyebrow mb-1.5 block text-muted-foreground">
                {view === "season" ? "Season" : "Team"}
              </span>
              <select
                value={view === "season" ? activeSeason : activeTeam}
                onChange={(e) =>
                  view === "season" ? setSeason(e.target.value) : setTeamName(e.target.value)
                }
                className={cn(INPUT, "py-2")}
              >
                {(view === "season" ? seasons : teamNames).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}

        {loading ? (
          <LoadingBlock label="Reading the record book" />
        ) : !categories.length ? (
          <div className="mt-6">
            <EmptyBlock sport="baseball">
              No records yet. Once a season is imported into the Stats Vault, the record book fills in
              automatically.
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
                    <LeaderBoard
                      key={board.key}
                      board={board}
                      note={view === "season" ? activeSeason : view === "team" ? "Career" : "All-time"}
                    />
                  ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}