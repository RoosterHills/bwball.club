import { useState } from "react";
import { ArrowRight, Upload } from "lucide-react";
import { parseGameChanger } from "@/lib/gamechanger";
import { CATEGORY_LABEL } from "@/lib/stats";
import { BTN, CARD, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const SOURCES = [
  { value: "gamechanger", label: "GameChanger export" },
  { value: "csv", label: "Another stat export (CSV)" },
];

const teamLabel = (team) => [team.age_group, team.name].filter(Boolean).join(" ");

export default function VaultUpload({ teams, onReady }) {
  const [source, setSource] = useState("gamechanger");
  const [teamId, setTeamId] = useState("");
  const [level, setLevel] = useState("");
  const [season, setSeason] = useState("");
  const [label, setLabel] = useState("");
  const [filename, setFilename] = useState("");
  const [paste, setPaste] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const analyze = (text, name) => {
    setError("");
    const parsed = parseGameChanger(text);
    if (!parsed.playerCount) {
      setResult(null);
      setError(
        "No player rows found. A GameChanger export needs a First and Last column (or a single player name column) plus at least one stat column."
      );
      return;
    }
    setResult(parsed);
    setFilename(name || "");
    if (!season) setSeason(parsed.meta.season || "");
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    analyze(await file.text(), file.name);
  };

  const selectTeam = (value) => {
    setTeamId(value);
    const found = teams.find((team) => team.id === value);
    if (found?.season) setSeason((current) => current || found.season);
    setLevel((current) => current || found?.age_group || "");
  };

  // Levels keep datasets apart: middle school numbers never join high school.
  const levelOptions = Array.from(
    new Set(teams.map((team) => team.age_group).filter(Boolean))
  ).sort();

  const ready = result && teamId && level;

  return (
    <div className="space-y-5">
      <div className={cn(CARD, "p-5")}>
        <h2 className="display text-2xl leading-none">Upload season data</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Drop in a GameChanger team stats export. Every column is read and kept — batting, pitching,
          fielding, base running and anything else the file carries — then matched to player records
          before anything is written to the vault.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="vault-source">Source</label>
            <select id="vault-source" value={source} onChange={(e) => setSource(e.target.value)} className={INPUT}>
              {SOURCES.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor="vault-team">Team</label>
            <select id="vault-team" value={teamId} onChange={(e) => selectTeam(e.target.value)} className={INPUT}>
              <option value="">Choose a team</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>{teamLabel(team)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor="vault-level">Level</label>
            <input
              id="vault-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className={INPUT}
              placeholder="High School"
              list="vault-level-options"
            />
            <datalist id="vault-level-options">
              {levelOptions.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </div>
          <div>
            <label className={LABEL} htmlFor="vault-season">Season</label>
            <input
              id="vault-season"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className={INPUT}
              placeholder="Spring 2027"
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="vault-label">Vault entry label (optional)</label>
            <input
              id="vault-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className={INPUT}
              placeholder="GameChanger — 13U Eagles Spring 2027"
            />
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border bg-secondary/30 px-4 py-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70 transition-colors hover:border-accent hover:text-accent">
          <Upload className="h-4 w-4" />
          {filename || "Choose the GameChanger CSV"}
          <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={onFile} className="hidden" />
        </label>

        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          rows={4}
          className={`${INPUT} mt-3`}
          placeholder="…or paste the export here"
        />
        <button
          type="button"
          onClick={() => analyze(paste, "pasted export")}
          disabled={!paste.trim()}
          className={`${BTN.ghost} mt-3`}
        >
          Read pasted data
        </button>

        {error ? (
          <p className="mt-4 border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      {result ? (
        <div className={cn(CARD, "p-5")}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-accent">Import review</p>
              <h3 className="display mt-1 text-xl leading-none">What the file carries</h3>
            </div>
            <p className="num text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {result.playerCount} players · {result.fieldCount} stored values
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Players found", String(result.playerCount)],
              ["Stat categories", String(result.sections.length)],
              ["Columns imported", String(result.columns.length)],
              [
                "Season data found",
                result.meta.season
                  ? `Yes · ${result.meta.season}`
                  : season
                    ? `Yes · ${season}`
                    : "Not in file",
              ],
            ].map(([term, value]) => (
              <div key={term} className="border border-border/70 px-3 py-2.5">
                <dt className="eyebrow text-muted-foreground/70">{term}</dt>
                <dd className="mt-1 truncate text-sm font-semibold leading-snug">{value}</dd>
              </div>
            ))}
          </dl>

          {result.meta.teamName ? (
            <p className="mt-3 text-[11px] text-muted-foreground">
              Team in file: <span className="font-semibold text-foreground/80">{result.meta.teamName}</span>
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {result.sections.map((section) => (
              <span
                key={section.key}
                className="rounded-[3px] border border-border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-foreground/70"
              >
                {section.label} · {section.headers.length} columns
              </span>
            ))}
          </div>

          <div className="mt-5 max-h-[300px] overflow-auto border border-border/60">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-secondary/70">
                <tr className="border-b border-border">
                  <th className={cn(LABEL, "px-3 py-2")}>Source column</th>
                  <th className={cn(LABEL, "px-3 py-2")}>Vault key</th>
                  <th className={cn(LABEL, "px-3 py-2")}>Category</th>
                  <th className={cn(LABEL, "px-3 py-2")}>Example</th>
                </tr>
              </thead>
              <tbody>
                {result.columns.map((column) => (
                  <tr key={column.source} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 font-medium">{column.source}</td>
                    <td className="num px-3 py-2 text-muted-foreground">{column.key}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {CATEGORY_LABEL[column.category] || column.category}
                    </td>
                    <td className="num px-3 py-2 text-muted-foreground">{String(column.sample).slice(0, 18)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!ready}
              onClick={() =>
                onReady({
                  result,
                  context: { source, teamId, level, season, label, filename },
                })
              }
              className={BTN.accent}
            >
              Review player matches <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {!teamId ? (
              <p className="text-[11px] text-muted-foreground">
                Choose the team these numbers belong to.
              </p>
            ) : !level ? (
              <p className="text-[11px] text-muted-foreground">
                Add the level of play so these numbers stay separate from every other level.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}