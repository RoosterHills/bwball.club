import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, UserPlus } from "lucide-react";
import { SPORTS } from "@/lib/sportThemes";
import { recordLine, teamPath } from "@/lib/selectors";
import SportMark from "@/components/sport/SportMark";
import { isCurrentRoster, stageLabel } from "@/lib/playerStatus";
import { useMembership } from "@/hooks/useMembership";
import InviteDrawer from "@/components/onboarding/InviteDrawer";
import { BTN } from "@/lib/styles";

function Panel({ title, children }) {
  return (
    <div className="min-w-0">
      <p className="eyebrow text-muted-foreground">{title}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

const TEAM_LINKS = [
  { key: "gamechanger_url", label: "GameChanger" },
  { key: "stats_url", label: "Stats" },
  { key: "roster_url", label: "Roster page" },
  { key: "watch_live_url", label: "Watch live" },
  { key: "store_url", label: "Team store" },
];

export default function TeamCoachPanel({ team, sport, sponsorName, players, events, announcements, resources }) {
  const { canInviteForTeam } = useMembership();
  const [inviteOpen, setInviteOpen] = useState(false);
  const theme = SPORTS[sport?.slug] || null;
  const roster = players.filter((player) => player.team === team.id && isCurrentRoster(player));
  const next = events.filter((event) => event.team === team.id).slice(0, 3);
  const notes = announcements.filter((item) => !item.team || item.team === team.id).slice(0, 3);
  const files = resources.filter((item) => !item.team || item.team === team.id);
  const links = TEAM_LINKS.filter((link) => team[link.key]);
  const displayName = [sponsorName, team.age_group, team.name].filter(Boolean).join(" ");
  const sportKey = String(sport?.slug || sport?.name || "")
    .toLowerCase()
    .includes("basket")
    ? "basketball"
    : "baseball";
  const showInvite = canInviteForTeam(team.id);

  return (
    <section className="border border-border bg-card">
      <div className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-4">
        {theme?.mark ? <SportMark mark={theme.mark} className="h-12 w-12 shrink-0" /> : null}
        <div className="min-w-0 flex-1">
          <p className="eyebrow" style={{ color: theme?.accent }}>
            {sport?.name || "Big Walnut Ball Club"}
          </p>
          <h2 className="display mt-1 truncate text-2xl">{displayName}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {[recordLine(team), team.season, team.division].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showInvite ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setInviteOpen(true);
              }}
              className={BTN.accent}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite Player / Family
            </button>
          ) : null}
          <Link
            to={teamPath(team)}
            className="inline-flex items-center gap-1.5 border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/80 hover:border-accent hover:text-accent"
          >
            Team hub <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="grid gap-6 px-5 py-5 lg:grid-cols-2">
        <Panel title={`Roster · ${roster.length}`}>
          {roster.length ? (
            <ul className="divide-y divide-border border border-border">
              {roster.map((player) => (
                <li key={player.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                  <span className="min-w-0 truncate font-medium">{player.name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {player.positions ? <span>{player.positions}</span> : null}
                    {player.jersey_number ? <span className="num">#{player.jersey_number}</span> : null}
                    <span className="border border-border px-1.5 py-0.5">
                      {stageLabel(player)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
              No players on this roster yet.
            </p>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Next up">
            {next.length ? (
              <ul className="divide-y divide-border border border-border">
                {next.map((event) => (
                  <li key={event.id} className="px-3.5 py-2.5">
                    <p className="truncate text-sm font-medium">{event.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {new Date(event.start).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                Nothing scheduled yet.
              </p>
            )}
          </Panel>

          <Panel title="Team notes">
            {notes.length ? (
              <ul className="space-y-2">
                {notes.map((item) => (
                  <li key={item.id} className="border border-border px-3.5 py-2.5">
                    <p className="text-sm font-medium">{item.title}</p>
                    {item.body ? (
                      <p className="mt-1 truncate text-xs leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                No announcements posted.
              </p>
            )}
          </Panel>
        </div>
      </div>

      {files.length || links.length ? (
        <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-border px-5 py-4">
          {files.slice(0, 4).map((file) => (
            <a
              key={file.id}
              href={file.file_url || file.link_url || "#"}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/60 hover:text-accent"
            >
              {file.title}
            </a>
          ))}
          {links.map((link) => (
            <a
              key={link.key}
              href={team[link.key]}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/60 hover:text-accent"
            >
              {link.label}
            </a>
          ))}
        </div>
      ) : null}

      <InviteDrawer
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultSports={[sportKey]}
        teamLabel={displayName}
      />
    </section>
  );
}