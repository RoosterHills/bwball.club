import { useState } from "react";
import { GitMerge } from "lucide-react";
import { mergePlayers } from "@/lib/merge";
import { aliasList } from "@/lib/matching";
import { BTN, CARD, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function VaultIdentity({ players = [], stats = [], onMerged }) {
  const available = players.filter((player) => !player.merged_into);
  const merged = players.filter((player) => player.merged_into);
  const [duplicateId, setDuplicateId] = useState("");
  const [primaryId, setPrimaryId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const duplicate = available.find((player) => player.id === duplicateId) || null;
  const primary = available.find((player) => player.id === primaryId) || null;
  const seasonsFor = (id) => stats.filter((stat) => stat.player === id).length;
  const blocked = !duplicate || !primary || duplicate.id === primary.id || busy;

  const run = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const summary = await mergePlayers({ primary, duplicate });
      setResult(summary);
      setDuplicateId("");
      setPrimaryId("");
      onMerged?.();
    } catch {
      setError("Could not merge these records. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className={cn(CARD, "p-5")}>
        <p className="eyebrow text-accent">One athlete, one record</p>
        <h2 className="display mt-1 text-2xl leading-none">Merge player identities</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          League and tournament exports often add a suffix to a player's name. Merge the duplicate
          into the real record: every season, milestone, photo and card moves across, and the old
          name becomes an alias so future imports find the right athlete.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="merge-duplicate">
              Duplicate record
            </label>
            <select
              id="merge-duplicate"
              value={duplicateId}
              onChange={(event) => setDuplicateId(event.target.value)}
              className={cn(INPUT, "mt-1.5")}
            >
              <option value="">Choose the duplicate…</option>
              {available.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name} · {seasonsFor(player.id)} seasons
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL} htmlFor="merge-primary">
              Keep this identity
            </label>
            <select
              id="merge-primary"
              value={primaryId}
              onChange={(event) => setPrimaryId(event.target.value)}
              className={cn(INPUT, "mt-1.5")}
            >
              <option value="">Choose the primary record…</option>
              {available.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name} · {seasonsFor(player.id)} seasons
                </option>
              ))}
            </select>
          </div>
        </div>

        {duplicate && primary && duplicate.id !== primary.id ? (
          <div className="mt-4 border border-border bg-secondary/40 p-4 text-xs">
            <p className="font-semibold">
              {duplicate.name}{" "}
              <span className="font-normal text-muted-foreground">becomes an alias of</span>{" "}
              {primary.name}
            </p>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">
              {seasonsFor(duplicate.id)} duplicate{" "}
              {seasonsFor(duplicate.id) === 1 ? "season folds" : "seasons fold"} into{" "}
              {seasonsFor(primary.id)} existing{" "}
              {seasonsFor(primary.id) === 1 ? "season" : "seasons"}. The old profile redirects to{" "}
              {primary.name}.
            </p>
            {aliasList(primary).length ? (
              <p className="mt-1.5 text-muted-foreground">
                Existing aliases: {aliasList(primary).join(", ")}
              </p>
            ) : null}
          </div>
        ) : null}

        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}
        {result ? (
          <p className="mt-3 border border-accent/40 bg-accent/5 px-3 py-2 text-xs">
            Merged. {result.statsMoved} seasons moved, {result.statsCombined} combined,{" "}
            {result.aliases.length} alias{result.aliases.length === 1 ? "" : "es"} recorded.
          </p>
        ) : null}

        <button type="button" onClick={run} disabled={blocked} className={cn(BTN.accent, "mt-4")}>
          <GitMerge className="h-3.5 w-3.5" /> {busy ? "Merging…" : "Merge records"}
        </button>
      </div>

      {merged.length ? (
        <div className={cn(CARD, "p-5")}>
          <p className="eyebrow text-muted-foreground/70">Merged identities</p>
          <ul className="mt-3 space-y-2 text-xs">
            {merged.map((player) => {
              const target = players.find((entry) => entry.id === player.merged_into);
              return (
                <li
                  key={player.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 last:border-0"
                >
                  <span className="font-semibold">{player.name}</span>
                  <span className="text-muted-foreground">
                    → {target?.name || "primary record"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}