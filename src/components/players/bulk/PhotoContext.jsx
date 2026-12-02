import { INPUT, LABEL } from "@/lib/styles";

const today = () =>
  new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

// Where the batch belongs. Every photo in it inherits these values, so nobody
// files a season's worth of pictures by hand.
export default function PhotoContext({
  sports,
  teams,
  seasons,
  sportId,
  teamId,
  seasonId,
  uploaderName,
  disabled,
  onChange,
}) {
  const teamOptions = teams.filter((team) => !sportId || team.sport === sportId);
  const seasonOptions = seasons.filter((season) => !sportId || !season.sport || season.sport === sportId);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={LABEL} htmlFor="photo-sport">
            Program
          </label>
          <select
            id="photo-sport"
            value={sportId}
            disabled={disabled}
            onChange={(event) => onChange({ sportId: event.target.value, teamId: "", seasonId: "" })}
            className={INPUT}
          >
            <option value="">Choose a program</option>
            {sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL} htmlFor="photo-team">
            Team
          </label>
          <select
            id="photo-team"
            value={teamId}
            disabled={disabled}
            onChange={(event) => onChange({ teamId: event.target.value })}
            className={INPUT}
          >
            <option value="">Choose a team</option>
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {[team.age_group, team.name].filter(Boolean).join(" ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL} htmlFor="photo-season">
            Season (optional)
          </label>
          <select
            id="photo-season"
            value={seasonId}
            disabled={disabled}
            onChange={(event) => onChange({ seasonId: event.target.value })}
            className={INPUT}
          >
            <option value="">General team gallery</option>
            {seasonOptions.map((season) => (
              <option key={season.id} value={season.id}>
                {season.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 border border-dashed border-border bg-secondary/30 px-3 py-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        <span className="text-accent">Every photo inherits</span>
        <span>Program</span>
        <span>Team</span>
        <span>Season</span>
        <span>{today()}</span>
        <span className="truncate">{uploaderName || "Uploaded by you"}</span>
      </div>
    </div>
  );
}