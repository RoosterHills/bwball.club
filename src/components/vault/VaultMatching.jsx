import { useMemo, useState } from "react";
import { AlertTriangle, Check, Plus, UserX } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { logAudit } from "@/lib/audit";
import { confidenceLabel, resolveRow } from "@/lib/matching";
import { seasonYear } from "@/lib/career";
import { useSiteData } from "@/hooks/useSiteData";
import { BTN, CARD, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const parseJson = (value, fallback) => {
  try {
    const parsed = JSON.parse(value || "null");
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const mergeFields = (existingJson, incoming) => {
  const base = parseJson(existingJson, []);
  const byKey = new Map((Array.isArray(base) ? base : []).map((field) => [field.key, field]));
  incoming.forEach((field) => byKey.set(field.key, field));
  return Array.from(byKey.values());
};

const MODE_STYLE = {
  match: "border-accent/40 bg-accent/10 text-accent",
  review: "border-primary/30 bg-primary/5 text-foreground",
  create: "border-border bg-secondary text-foreground/70",
  skip: "border-destructive/40 bg-destructive/5 text-destructive",
};

const MODE_LABEL = {
  match: "Matched",
  review: "Needs a decision",
  create: "New profile",
  skip: "Left out",
};

export default function VaultMatching({ session, players, teams, onBack, onCommitted }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { sports, organization } = useSiteData();
  const [rows, setRows] = useState(() =>
    session.result.players.map((player) => {
      const resolved = resolveRow(player.name, players);
      return {
        ...player,
        mode: resolved.mode,
        playerId: resolved.playerId,
        suggestions: resolved.suggestions,
      };
    })
  );
  const [busy, setBusy] = useState(false);

  const team = teams.find((entry) => entry.id === session.context.teamId) || null;
  const season = session.context.season || session.result.meta.season || team?.season || "";
  // The team name from the export is stored on every season record, forever.
  const importedTeamName =
    session.result.meta.teamName ||
    (team ? [team.age_group, team.name].filter(Boolean).join(" ") : "");
  const year = seasonYear(season);

  // Context is written onto every row, so a view can always isolate one level,
  // one program, one season and one team later on.
  const level = session.context.level || team?.age_group || "";
  const programName = sports.find((sport) => sport.id === team?.sport)?.name || "";
  const organizationId = organization?.id || "";
  const organizationName = organization?.name || "";

  const decisions = rows.filter((row) => row.mode === "review").length;
  const chosen = useMemo(
    () => rows.filter((row) => row.mode === "match" && row.playerId),
    [rows]
  );
  const duplicates = useMemo(() => {
    const seen = new Map();
    chosen.forEach((row) => seen.set(row.playerId, (seen.get(row.playerId) || 0) + 1));
    return Array.from(seen.values()).filter((count) => count > 1).length;
  }, [chosen]);

  const update = (name, patch) =>
    setRows((current) =>
      current.map((row) => (row.name === name ? { ...row, ...patch } : row))
    );

  const chooseSuggestion = (row, suggestion) =>
    update(row.name, { mode: "match", playerId: suggestion.player.id, playerName: suggestion.player.name });

  const choosePlayer = (row, playerId) => {
    const player = players.find((entry) => entry.id === playerId);
    update(row.name, { mode: playerId ? "match" : "review", playerId, playerName: player?.name || "" });
  };

  const commit = async () => {
    setBusy(true);
    const errors = [];
    const createdIds = [];
    const previous = [];
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let missing = 0;

    try {
      const working = rows.filter((row) => row.mode !== "skip");
      skipped += rows.length - working.length;

      for (const row of working.filter((entry) => entry.mode === "create")) {
        try {
          const record = await base44.entities.Player.create({
            name: row.name,
            status: "active",
            sport: team?.sport || "",
            team: session.context.teamId,
            season,
            jersey_number: row.jersey || "",
            first_season: year || "",
          });
          row.playerId = record.id;
          row.playerName = record.name;
        } catch {
          errors.push(`${row.name}: player profile could not be created`);
        }
      }

      const existing = session.context.teamId
        ? await base44.entities.PlayerStat.filter({ team: session.context.teamId })
        : [];
      const byKey = new Map(
        existing.map((stat) => [`${stat.player}|${stat.season}`, stat])
      );

      for (const row of working) {
        if (!row.playerId) {
          skipped += 1;
          continue;
        }
        if (!row.fields.length) missing += 1;

        const playerName =
          row.playerName || players.find((entry) => entry.id === row.playerId)?.name || row.name;
        const found = byKey.get(`${row.playerId}|${season}`);
        const fields = found ? mergeFields(found.fields, row.fields) : row.fields;
        const metrics = fields.map((field) => `${field.short}: ${field.value}`).join("\n");
        const categories = Array.from(new Set(fields.map((field) => field.category))).join(",");
        const raw = { ...parseJson(found?.raw, {}), ...row.raw };

        try {
          if (found) {
            previous.push({
              id: found.id,
              metrics: found.metrics || "",
              games: found.games || 0,
              source: found.source || "",
              fields: found.fields || "",
              raw: found.raw || "",
              categories: found.categories || "",
            });
            await base44.entities.PlayerStat.update(found.id, {
              player_name: playerName,
              metrics,
              fields: JSON.stringify(fields),
              raw: JSON.stringify(raw),
              categories,
              games: row.games || found.games || 0,
              season,
              season_year: year,
              level,
              team: session.context.teamId,
              team_name: importedTeamName,
              sport: team?.sport || "",
              program_name: programName,
              organization: organizationId,
              organization_name: organizationName,
              source: "GameChanger",
            });
            updated += 1;
          } else {
            const record = await base44.entities.PlayerStat.create({
              player: row.playerId,
              player_name: playerName,
              sport: team?.sport || "",
              program_name: programName,
              organization: organizationId,
              organization_name: organizationName,
              level,
              team: session.context.teamId,
              team_name: importedTeamName,
              season,
              season_year: year,
              games: row.games || 0,
              metrics,
              fields: JSON.stringify(fields),
              raw: JSON.stringify(raw),
              categories,
              source: "GameChanger",
            });
            createdIds.push(record.id);
            added += 1;
          }
        } catch {
          errors.push(`${playerName}: statistics could not be saved`);
        }
      }

      const duplicateCount = (() => {
        const seen = new Map();
        working.forEach((row) => {
          if (!row.playerId) return;
          seen.set(row.playerId, (seen.get(row.playerId) || 0) + 1);
        });
        return Array.from(seen.values()).filter((count) => count > 1).length;
      })();

      await base44.entities.StatImport.create({
        source: session.context.source,
        label:
          session.context.label ||
          `${session.context.source === "gamechanger" ? "GameChanger" : "Stats"} — ${[
            team?.age_group,
            team?.name,
            season,
          ]
            .filter(Boolean)
            .join(" ")}`,
        filename: session.context.filename,
        sport: team?.sport || "",
        team: session.context.teamId,
        season,
        year,
        team_name: importedTeamName,
        detected_team: session.result.meta.teamName,
        detected_season: session.result.meta.season,
        categories: session.result.sections.map((section) => section.key).join(","),
        status: errors.length && !added && !updated ? "failed" : "committed",
        rows_total: rows.length,
        rows_added: added,
        rows_updated: updated,
        rows_skipped: skipped,
        duplicate_count: duplicateCount,
        missing_count: missing,
        errors: errors.join("\n"),
        created_ids: JSON.stringify(createdIds),
        previous: JSON.stringify(previous),
        imported_by_email: user?.email || "",
      });

      logAudit({
        action: "Imported",
        entity: "PlayerStat",
        label: `${added} added, ${updated} updated`,
        note: session.context.label || session.context.filename || "Stats Vault",
      });

      toast({ title: "Stats vaulted", description: `${added} added · ${updated} updated` });
      onCommitted({ added, updated, skipped, missing, duplicates: duplicateCount, errors: errors.length });
    } catch {
      toast({ title: "Could not commit the import", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const blocked = decisions > 0 || !session.context.teamId;

  return (
    <div className={cn(CARD, "p-5")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-accent">Player matching</p>
          <h3 className="display mt-1 text-xl leading-none">
            {rows.length} players from the file
          </h3>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {team ? [team.age_group, team.name].filter(Boolean).join(" ") : "No team"} · {season || "No season"}
            {level ? ` · ${level}` : ""}. Nothing is merged automatically — confirm each row.
          </p>
        </div>
        <button type="button" onClick={onBack} className={BTN.small}>
          Back to the file
        </button>
      </div>

      {decisions ? (
        <p className="mt-4 flex items-start gap-2 border border-accent/40 bg-accent/5 px-3 py-2 text-xs">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          {decisions} {decisions === 1 ? "player needs" : "players need"} a decision before the vault
          will accept the file.
        </p>
      ) : null}

      {duplicates ? (
        <p className="mt-3 flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {duplicates} player {duplicates === 1 ? "is" : "are"} selected twice. Their rows are combined
          into one season record so no numbers are lost.
        </p>
      ) : null}

      <div className="mt-4 max-h-[520px] overflow-auto border border-border/60">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-secondary/70">
            <tr className="border-b border-border">
              <th className={cn(LABEL, "px-3 py-2")}>In the file</th>
              <th className={cn(LABEL, "px-3 py-2")}>Stats</th>
              <th className={cn(LABEL, "px-3 py-2")}>Profile</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-b border-border/60 align-top last:border-0">
                <td className="px-3 py-3">
                  <p className="font-semibold leading-tight">{row.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {[row.jersey ? `#${row.jersey}` : null, row.categories.join(" · ")]
                      .filter(Boolean)
                      .join(" · ") || "No stats read"}
                  </p>
                  <span
                    className={cn(
                      "mt-2 inline-block rounded-[3px] border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em]",
                      MODE_STYLE[row.mode]
                    )}
                  >
                    {MODE_LABEL[row.mode]}
                  </span>
                </td>
                <td className="num px-3 py-3 text-muted-foreground">
                  {row.fields.length} fields
                  <span className="mt-1 block text-[10px] uppercase tracking-[0.1em]">
                    {row.games ? `${row.games} games` : ""}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="space-y-1.5">
                    {row.suggestions.map((suggestion) => {
                      const active = row.mode === "match" && row.playerId === suggestion.player.id;
                      return (
                        <button
                          key={suggestion.player.id}
                          type="button"
                          onClick={() => chooseSuggestion(row, suggestion)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left transition-colors",
                            active
                              ? "border-accent bg-accent/10"
                              : "border-border hover:border-accent/60"
                          )}
                        >
                          <span className="truncate">
                            {suggestion.player.name}
                            {suggestion.matchedName &&
                            suggestion.matchedName !== suggestion.player.name ? (
                              <span className="ml-1 text-[10px] normal-case tracking-normal text-muted-foreground">
                                alias: {suggestion.matchedName}
                              </span>
                            ) : null}
                          </span>
                          <span className="num shrink-0 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                            {confidenceLabel(suggestion.confidence)} · {suggestion.confidence}%
                          </span>
                          {active ? <Check className="h-3 w-3 shrink-0 text-accent" /> : null}
                        </button>
                      );
                    })}

                    <select
                      value={row.mode === "match" ? row.playerId : ""}
                      onChange={(event) => choosePlayer(row, event.target.value)}
                      className={cn(INPUT, "py-1.5 text-xs")}
                      aria-label={`Choose a player profile for ${row.name}`}
                    >
                      <option value="">Choose another profile…</option>
                      {players.map((player) => (
                        <option key={player.id} value={player.id}>{player.name}</option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => update(row.name, { mode: "create", playerId: "", playerName: "" })}
                        className={cn(
                          "inline-flex items-center gap-1 border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]",
                          row.mode === "create"
                            ? "border-accent bg-accent/10 text-accent"
                            : "border-border text-muted-foreground hover:border-accent/60"
                        )}
                      >
                        <Plus className="h-3 w-3" /> New profile
                      </button>
                      <button
                        type="button"
                        onClick={() => update(row.name, { mode: "skip", playerId: "" })}
                        className={cn(
                          "inline-flex items-center gap-1 border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]",
                          row.mode === "skip"
                            ? "border-destructive bg-destructive/10 text-destructive"
                            : "border-border text-muted-foreground hover:border-destructive/60"
                        )}
                      >
                        <UserX className="h-3 w-3" /> Leave out
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={commit} disabled={busy || blocked} className={BTN.accent}>
          {busy ? "Writing to the vault…" : `Commit to the vault (${chosen.length + rows.filter((r) => r.mode === "create").length})`}
        </button>
        {blocked ? (
          <p className="text-[11px] text-muted-foreground">
            {!session.context.teamId ? "Choose a team first." : "Resolve the open rows to continue."}
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Season, career and all-time records update the moment you commit.
          </p>
        )}
      </div>
    </div>
  );
}