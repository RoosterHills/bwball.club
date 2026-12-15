import { seasonsTogether, teamShortName } from "@/lib/selectors";
import { buildTimeline, splitLines } from "@/lib/legacy";
import { careerTimeline } from "@/lib/career";
import { EMPTY_SCOPE, applyScope } from "@/lib/statScope";
import StatScopeBar from "@/components/stats/StatScopeBar";
import PlayerTimeline from "./PlayerTimeline";
import CareerTimeline from "./CareerTimeline";
import PlayerStats from "./PlayerStats";

const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "this athlete";

const Chapter = ({ eyebrow, title, children }) => (
  <section>
    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
    <h2 className="display mt-2 text-2xl leading-none sm:text-3xl">{title}</h2>
    <div className="mt-5">{children}</div>
  </section>
);

const WarmNote = ({ children }) => (
  <p className="bg-secondary/50 px-5 py-7 text-center text-sm leading-relaxed text-muted-foreground">
    {children}
  </p>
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
  const scopedStats = applyScope(stats, scope, sportName);
  const awards = splitLines(player.awards);
  const achievements = splitLines(player.achievements);
  const documents = canSeeDocuments ? splitLines(player.documents) : [];
  const name = firstName(player.name);

  const heritageBits = [
    teamShortName(team),
    sport?.name,
    player.jersey_number ? `#${player.jersey_number}` : "",
    player.positions,
    player.first_season ? `First season ${player.first_season}` : "",
    together ? `${together.season} seasons together` : "",
    player.graduation_year ? `Class of ${player.graduation_year}` : "",
    player.coaches ? `Coaches: ${player.coaches}` : "",
  ].filter(Boolean);

  return (
    <div className="space-y-12">
      {heritageBits.length ? (
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {heritageBits.join(" · ")}
        </p>
      ) : null}

      <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
        <div className="space-y-12">
          <StatScopeBar
            stats={stats}
            scope={scope}
            onChange={onScope}
            sportName={sportName}
            teamName={teamName}
          />

          <Chapter eyebrow="Season by season" title={`${name}'s chapters`}>
            {careerTimeline(scopedStats, teamName).length ? (
              <CareerTimeline entries={careerTimeline(scopedStats, teamName)} />
            ) : (
              <WarmNote>
                {name}&apos;s season chapters will fill in as coaches vault box scores — every year
                in the club becomes a page in the yearbook.
              </WarmNote>
            )}
          </Chapter>

          <Chapter eyebrow="Career timeline" title="Moments that stuck">
            {timeline.length ? (
              <PlayerTimeline entries={timeline} />
            ) : (
              <WarmNote>
                Milestones, firsts, and coach notes land here — the kind of stuff grandparents
                save screenshots of.
              </WarmNote>
            )}
          </Chapter>

          <Chapter eyebrow="The numbers" title="Varsity lines &amp; club stats">
            <PlayerStats stats={scopedStats} teamName={teamName} ranks={ranks} />
          </Chapter>
        </div>

        <aside className="space-y-10">
          {awards.length ? (
            <Chapter eyebrow="Hardware" title="Awards">
              <ul className="space-y-2.5 border-l-2 border-accent/40 pl-4">
                {awards.map((award) => (
                  <li key={award} className="text-sm leading-snug">
                    {award}
                  </li>
                ))}
              </ul>
            </Chapter>
          ) : null}

          {achievements.length ? (
            <Chapter eyebrow="On the record" title="Achievements">
              <ul className="space-y-2.5 border-l border-border pl-4">
                {achievements.map((item) => (
                  <li key={item} className="text-sm leading-snug">
                    {item}
                  </li>
                ))}
              </ul>
            </Chapter>
          ) : null}

          {player.team_history ? (
            <Chapter eyebrow="Where they&apos;ve been" title="Team history">
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {player.team_history}
              </p>
            </Chapter>
          ) : null}

          {player.seasons_played ? (
            <Chapter eyebrow="In the club" title="Seasons">
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {player.seasons_played}
              </p>
            </Chapter>
          ) : null}

          {documents.length ? (
            <Chapter eyebrow="Family files" title="Documents">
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
            </Chapter>
          ) : null}

          {!awards.length &&
          !achievements.length &&
          !player.team_history &&
          !player.seasons_played &&
          !documents.length ? (
            <WarmNote>
              Coach notes, awards, and season memories will sit here as the record grows — quiet
              until there&apos;s something worth keeping.
            </WarmNote>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
