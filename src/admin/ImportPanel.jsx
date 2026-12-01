import { useState } from "react";
import { Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { parseDelimited } from "@/lib/csv";
import { buildPreviewRows, suggestMapping } from "@/lib/importers";
import { logAudit } from "@/lib/audit";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import MappingStep from "./import/MappingStep";
import PreviewStep from "./import/PreviewStep";
import ImportHistory from "./import/ImportHistory";

const SOURCES = [
  { value: "gamechanger", label: "GameChanger" },
  { value: "maxpreps", label: "MaxPreps" },
  { value: "perfect_game", label: "Perfect Game" },
  { value: "tourney_machine", label: "Tourney Machine" },
  { value: "csv", label: "CSV file" },
  { value: "excel", label: "Excel export (saved as CSV)" },
  { value: "other", label: "Other source" },
];

const sourceLabel = (value) => SOURCES.find((s) => s.value === value)?.label || "Import";

export default function ImportPanel() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { sports, organization } = useSiteData();
  const { items: teams } = useCollection("Team", "sort_order");
  const { items: players } = useCollection("Player", "sort_order");
  const { items: imports, loading: importsLoading, reload: reloadImports } = useCollection(
    "StatImport",
    "-created_date"
  );

  const [source, setSource] = useState("gamechanger");
  const [label, setLabel] = useState("");
  const [filename, setFilename] = useState("");
  const [teamId, setTeamId] = useState("");
  const [season, setSeason] = useState("");
  const [parsed, setParsed] = useState(null);
  const [mapping, setMapping] = useState({});
  const [preview, setPreview] = useState([]);
  const [step, setStep] = useState("upload");
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);

  const team = teams.find((t) => t.id === teamId) || null;
  const sportId = team?.sport || "";
  const sportSlug = sports.find((s) => s.id === sportId)?.slug || "";
  // Every row keeps its own level and program so views never blend them.
  const level = team?.age_group || "";
  const programName = sports.find((s) => s.id === sportId)?.name || "";

  const analyze = (text, name) => {
    const result = parseDelimited(text);
    if (!result.headers.length) {
      toast({ title: "No columns found", description: "Paste a header row and at least one record.", variant: "destructive" });
      return;
    }
    setParsed(result);
    setMapping(suggestMapping(result.headers));
    setFilename(name || "");
    setSummary(null);
    setStep("map");
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    analyze(await file.text(), file.name);
  };

  const selectTeam = (value) => {
    setTeamId(value);
    const found = teams.find((t) => t.id === value);
    if (found?.season) setSeason(found.season);
  };

  const goPreview = () => {
    setPreview(
      buildPreviewRows({
        rows: parsed.rows,
        mapping,
        players,
        seasonLabel: season,
      })
    );
    setStep("preview");
  };

  const assign = (index, playerId) => {
    const player = players.find((p) => p.id === playerId) || null;
    setPreview((rows) =>
      rows.map((row) =>
        row.index === index
          ? { ...row, player, status: player ? "matched" : row.status, createProspect: false }
          : row
      )
    );
  };

  const setProspect = (index, checked) => {
    setPreview((rows) =>
      rows.map((row) => (row.index === index ? { ...row, createProspect: checked } : row))
    );
  };

  const commit = async () => {
    setBusy(true);
    const errors = [];
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const createdIds = [];
    const previous = [];

    try {
      const rows = preview.filter((row) => row.metrics);
      skipped += preview.length - rows.length;

      const prospects = rows.filter((row) => !row.player && row.createProspect);
      const createdPlayers = [];
      for (const row of prospects) {
        try {
          const record = await base44.entities.Player.create({
            name: row.name,
            status: "prospect",
            sport: sportId,
            team: teamId,
            season: row.season || season,
            jersey_number: row.jersey || "",
          });
          createdPlayers.push({ index: row.index, record });
        } catch {
          errors.push(`${row.name}: prospect profile could not be created`);
        }
      }
      createdPlayers.forEach(({ index, record }) => {
        const row = rows.find((r) => r.index === index);
        if (row) row.player = record;
      });

      const existing = teamId ? await base44.entities.PlayerStat.filter({ team: teamId }) : [];
      const byKey = new Map(existing.map((stat) => [`${stat.player}|${stat.season}`, stat]));

      for (const row of rows) {
        if (!row.player) {
          skipped += 1;
          continue;
        }
        const key = `${row.player.id}|${row.season || season}`;
        const found = byKey.get(key);
        try {
          if (found) {
            previous.push({
              id: found.id,
              metrics: found.metrics || "",
              games: found.games || 0,
              source: found.source || "",
            });
            await base44.entities.PlayerStat.update(found.id, {
              metrics: row.metrics,
              games: row.games || found.games || 0,
              player_name: row.player.name,
              season: row.season || season,
              level,
              team: teamId,
              sport: sportId,
              program_name: programName,
              organization: organization?.id || "",
              organization_name: organization?.name || "",
              source: sourceLabel(source),
            });
            updated += 1;
          } else {
            const record = await base44.entities.PlayerStat.create({
              player: row.player.id,
              player_name: row.player.name,
              sport: sportId,
              program_name: programName,
              organization: organization?.id || "",
              organization_name: organization?.name || "",
              level,
              team: teamId,
              season: row.season || season,
              games: row.games,
              metrics: row.metrics,
              source: sourceLabel(source),
            });
            createdIds.push(record.id);
            added += 1;
          }
        } catch {
          errors.push(`${row.player.name}: statistics could not be saved`);
        }
      }

      await base44.entities.StatImport.create({
        source,
        label: label || `${sourceLabel(source)} — ${[team?.age_group, team?.name, season].filter(Boolean).join(" ")}`,
        filename,
        sport: sportId,
        team: teamId,
        season,
        status: errors.length && !added && !updated ? "failed" : "committed",
        rows_total: preview.length,
        rows_added: added,
        rows_updated: updated,
        rows_skipped: skipped,
        errors: errors.join("\n"),
        created_ids: JSON.stringify(createdIds),
        previous: JSON.stringify(previous),
        imported_by_email: user?.email || "",
      });

      logAudit({
        action: "Imported",
        entity: "PlayerStat",
        label: `${added} added, ${updated} updated`,
        note: label || filename || sourceLabel(source),
      });

      setSummary({ added, updated, skipped, errors: errors.length });
      setParsed(null);
      setPreview([]);
      setPaste("");
      setFilename("");
      setLabel("");
      setStep("upload");
      await reloadImports();
      toast({ title: "Import complete", description: `${added} added · ${updated} updated` });
    } catch {
      toast({ title: "Import failed", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {summary ? (
        <div className="border border-accent/40 bg-accent/5 px-4 py-3 text-xs">
          Import finished: {summary.added} added, {summary.updated} updated, {summary.skipped} skipped
          {summary.errors ? `, ${summary.errors} rows with problems` : ""}.
        </div>
      ) : null}

      {step === "upload" ? (
        <div className="space-y-5 border border-border bg-card p-5">
          <div>
            <h3 className="display text-xl">1. Choose the source</h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
              The engine is provider-agnostic: any export with a player name column can be mapped into
              club statistics. Nothing is saved until you commit.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL} htmlFor="import-source">Source</label>
              <select id="import-source" value={source} onChange={(e) => setSource(e.target.value)} className={INPUT}>
                {SOURCES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL} htmlFor="import-team">Team</label>
              <select id="import-team" value={teamId} onChange={(e) => selectTeam(e.target.value)} className={INPUT}>
                <option value="">Choose a team</option>
                {teams.map((option) => (
                  <option key={option.id} value={option.id}>
                    {[option.age_group, option.name].filter(Boolean).join(" ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL} htmlFor="import-season">Season</label>
              <input
                id="import-season"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className={INPUT}
                placeholder="Spring 2027"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="import-label">Label (optional)</label>
              <input
                id="import-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className={INPUT}
                placeholder="GameChanger — High School Spring 2027"
              />
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <h3 className="display text-xl">2. Add the file</h3>
            <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border bg-secondary/30 px-4 py-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70 transition-colors hover:border-accent hover:text-accent">
              <Upload className="h-4 w-4" />
              {filename || "Choose a CSV file"}
              <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={onFile} className="hidden" />
            </label>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Excel exports save as CSV first. The file is read in your browser — nothing is uploaded
              until you commit the import.
            </p>
            <textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              rows={4}
              className={`${INPUT} mt-3`}
              placeholder="…or paste the export here (comma, semicolon or tab separated)"
            />
            <button
              type="button"
              onClick={() => analyze(paste, "pasted data")}
              disabled={!paste.trim() || !teamId}
              className={`${BTN.primary} mt-3`}
            >
              Analyze pasted data
            </button>
            {!teamId ? (
              <p className="mt-2 text-[11px] text-muted-foreground">Choose a team first so the numbers land in the right season record.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {step === "map" && parsed ? (
        <MappingStep
          headers={parsed.headers}
          rows={parsed.rows}
          mapping={mapping}
          sportSlug={sportSlug}
          onChange={(header, value) => setMapping((prev) => ({ ...prev, [header]: value }))}
          onBack={() => setStep("upload")}
          onPreview={goPreview}
        />
      ) : null}

      {step === "preview" ? (
        <PreviewStep
          rows={preview}
          players={players}
          onAssign={assign}
          onCreateProspect={setProspect}
          onBack={() => setStep("map")}
          onCommit={commit}
          busy={busy}
        />
      ) : null}

      <div>
        <h3 className="display text-xl">Import history</h3>
        <p className="mt-1 mb-3 text-xs text-muted-foreground">
          Every commit is recorded with its counts, errors and a rollback.
        </p>
        <ImportHistory imports={imports} loading={importsLoading} onRolledBack={reloadImports} />
      </div>
    </div>
  );
}