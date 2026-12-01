import { useMemo, useState } from "react";
import { seasonsTogether, teamShortName } from "@/lib/selectors";
import { buildTimeline, splitLines } from "@/lib/legacy";
import { careerTimeline, seasonYear } from "@/lib/career";
import { cn } from "@/lib/utils";
import PlayerTimeline from "./PlayerTimeline";
import CareerTimeline from "./CareerTimeline";
import PlayerStats from "./PlayerStats";

const Block = ({ title, children }) => (
  <section>
    <h2 className="display text-lg tracking-tight">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);

export default function PlayerStory({ player, team, sport, stats, milestones, teamName, ranks }) {
  const together = seasonsTogether(team);
  const timeline = buildTimeline(player, milestones, team);

  // Numbers are kept per team: a middle school season never counts toward a
  // high school line, and each team gets its own career totals.
  const groups = useMemo(() => {
    const map = new Map();
    stats.forEach((stat) => {
      const key = stat.team || stat.team_name || "club";
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: stat.team_name || teamName?.(stat.team) || "Club",
          current: Boolean(team?.id) && stat.team === team.id,
          latest: 0,
          stats: [],
        });
      }
      const group = map.get(key);
      group.stats.push(stat);
      group.latest = Math.max(
        group.latest,
        Number(stat.season_year || seasonYear(stat.season)) || 0
      );
    });
    return Array.from(map.values()).sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        b.latest - a.latest ||
        a.label.localeCompare(b.label)
    );
    // teamName is an inline helper; the team id and stats are what matter.
  }, [stats, team?.id]);

  const [picked, setPicked] = useState("");
  const active = groups.find((group) => group.key === picked) || groups[0] || null;
  const scopedStats = active ? active.stats : [];
  const scopedRanks = active?.current ? ranks : {};

  const facts = [
    ["Team", teamShortName(team)],
    ["Sport", sport?.name],
    ["Jersey", player.jersey_number ? `#${player.jersey_number}` : ""],
    ["Positions", player.positions],
    ["First season", player.first_season],
    ["Seasons together", together ? `${together.season} seasons` : ""],
    ["Graduation", player.graduation_year],
    ["Coaches", player.coaches],
  ].filter(([, value]) => value);

  const awards = splitLines(player.awards);
  const achievements = splitLines(player.achievements);
  const documents = splitLines(player.documents);

  return (
    <div className="space-y-8">
      {facts.length ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border border-border bg-card p-5 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="eyebrow text-muted-foreground/70">{label}</dt>
              <dd className="mt-1 text-sm font-semibold leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          {groups.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow text-muted-foreground/60">Team</span>
              {groups.map((group) => (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => setPicked(group.key)}
                  className={cn(
                    "border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    active?.key === group.key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground/70 hover:border-accent hover:text-accent"
                  )}
                >
                  {group.label}
                </button>
              ))}
            </div>
          ) : null}

          <Block title="Season timeline">
            <CareerTimeline entries={careerTimeline(scopedStats, teamName)} />
          </Block>

          <Block title="Career timeline">
            <PlayerTimeline entries={timeline} />
          </Block>

          <Block title="Statistics history">
            <PlayerStats stats={scopedStats} teamName={teamName} ranks={scopedRanks} />
          </Block>
        </div>

        <div className="space-y-8">
          {awards.length ? (
            <Block title="Awards">
              <ul className="space-y-2 border-l border-border pl-4">
                {awards.map((award) => (
                  <li key={award} className="text-sm leading-snug">
                    {award}
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {achievements.length ? (
            <Block title="Achievements">
              <ul className="space-y-2 border-l border-border pl-4">
                {achievements.map((item) => (
                  <li key={item} className="text-sm leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {player.team_history ? (
            <Block title="Team history">
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {player.team_history}
              </p>
            </Block>
          ) : null}

          {player.seasons_played ? (
            <Block title="Seasons in the club">
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {player.seasons_played}
              </p>
            </Block>
          ) : null}

          {documents.length ? (
            <Block title="Documents">
              <ul className="space-y-2">
                {documents.map((doc) => (
                  <li key={doc}>
                    <a
                      href={doc}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold uppercase tracking-[0.12em] text-accent hover:underline"
                    >
                      Open document
                    </a>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}
        </div>
      </div>
    </div>
  );
}