import { seasonsTogether, teamShortName } from "@/lib/selectors";
import { buildTimeline, splitLines } from "@/lib/legacy";
import { careerTimeline } from "@/lib/career";
import { EMPTY_SCOPE, applyScope } from "@/lib/statScope";
import StatScopeBar from "@/components/stats/StatScopeBar";
import PlayerTimeline from "./PlayerTimeline";
import CareerTimeline from "./CareerTimeline";
import PlayerStats from "./PlayerStats";

const Block = ({ title, children }) => (
  <section>
    <h2 className="display text-lg tracking-tight">{title}</h2>
    <div className="mt-3">{children}</div>
  </section>
);

export default function PlayerStory({
  player,
  team,
  sport,
  stats,
  milestones,
  teamName,
  ranks,
  scope = EMPTY_SCOPE,
  onScope,
  sportName,
  canSeeDocuments = false,
}) {
  const together = seasonsTogether(team);
  const timeline = buildTimeline(player, milestones, team);

  // Career totals are a view: they add up only the seasons the viewer put in
  // scope, so middle school and high school never blend on their own.
  const scopedStats = applyScope(stats, scope, sportName);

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
  const documents = canSeeDocuments ? splitLines(player.documents) : [];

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
          <StatScopeBar
            stats={stats}
            scope={scope}
            onChange={onScope}
            sportName={sportName}
            teamName={teamName}
          />

          <Block title="Season timeline">
            <CareerTimeline entries={careerTimeline(scopedStats, teamName)} />
          </Block>

          <Block title="Career timeline">
            <PlayerTimeline entries={timeline} />
          </Block>

          <Block title="Statistics history">
            <PlayerStats stats={scopedStats} teamName={teamName} ranks={ranks} />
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