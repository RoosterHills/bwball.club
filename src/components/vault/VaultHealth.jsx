import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { normalizeName } from "@/lib/importers";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

function Tile({ label, value, note }) {
  return (
    <div className={cn(CARD, "px-3 py-2.5")}>
      <p className="eyebrow text-muted-foreground/70">{label}</p>
      <p className={cn("num mt-1 text-xl font-semibold leading-none", value ? "text-destructive" : "")}>
        {value}
      </p>
      <p className="mt-1 text-[10px] text-muted-foreground">{note}</p>
    </div>
  );
}

function AlertList({ title, items, render, empty }) {
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
        <h3 className="display text-base leading-none">{title}</h3>
        <span className="num text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {items.length}
        </span>
      </div>
      <div className="px-4 py-3">
        {items.length ? (
          <ul className="space-y-1.5">
            {items.slice(0, 6).map((item, index) => (
              <li key={item.id || `${title}-${index}`} className="flex items-center gap-2 text-xs">
                <AlertTriangle className="h-3 w-3 shrink-0 text-accent" />
                <span className="min-w-0 flex-1 truncate">{render(item)}</span>
              </li>
            ))}
            {items.length > 6 ? (
              <li className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
                and {items.length - 6} more
              </li>
            ) : null}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
            {empty}
          </p>
        )}
      </div>
    </div>
  );
}

export default function VaultHealth({ players = [], stats = [], imports = [], claims = [], tags = [] }) {
  const alerts = useMemo(() => {
    const byName = new Map();
    players.forEach((player) => {
      const key = normalizeName(player.name);
      if (!key) return;
      byName.set(key, [...(byName.get(key) || []), player]);
    });
    const duplicates = Array.from(byName.values())
      .filter((group) => group.length > 1)
      .map((group) => ({
        id: group[0].id,
        label: `${group[0].name} appears ${group.length} times`,
        names: group.map((player) => player.name),
      }));

    const withStats = new Set(stats.map((stat) => stat.player).filter(Boolean));
    const noStats = players.filter((player) => !withStats.has(player.id));

    const claimed = new Set(
      claims.filter((claim) => claim.status === "approved").map((claim) => claim.player)
    );
    const unclaimed = players.filter((player) => !claimed.has(player.id));

    const tagged = new Set(
      tags.filter((tag) => tag.status === "approved" && tag.image).map((tag) => tag.player)
    );
    const noPhoto = players.filter(
      (player) =>
        !player.photo && !player.profile_photo && !player.card_photo && !tagged.has(player.id)
    );

    const incomplete = players.filter(
      (player) => !player.jersey_number || !player.positions || !player.team
    );

    const importErrors = imports.filter(
      (record) => record.status === "failed" || record.errors
    );

    return { duplicates, noStats, unclaimed, noPhoto, incomplete, importErrors };
  }, [players, stats, imports, claims, tags]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Tile label="Duplicate names" value={alerts.duplicates.length} note="Same name twice" />
        <Tile label="No statistics" value={alerts.noStats.length} note="Profiles waiting" />
        <Tile label="Unclaimed" value={alerts.unclaimed.length} note="No approved claim" />
        <Tile label="No photo" value={alerts.noPhoto.length} note="Needs a gallery photo" />
        <Tile label="Missing details" value={alerts.incomplete.length} note="Jersey, position, team" />
        <Tile label="Import errors" value={alerts.importErrors.length} note="Files with problems" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AlertList
          title="Duplicate players"
          items={alerts.duplicates}
          render={(item) => item.label}
          empty="Every name in the vault is unique."
        />
        <AlertList
          title="Profiles with no statistics"
          items={alerts.noStats}
          render={(player) => player.name}
          empty="Every player has a stat line."
        />
        <AlertList
          title="Unclaimed profiles"
          items={alerts.unclaimed}
          render={(player) => player.name}
          empty="Every profile has been claimed."
        />
        <AlertList
          title="Photo completion"
          items={alerts.noPhoto}
          render={(player) => player.name}
          empty="Every player has a photo."
        />
        <AlertList
          title="Missing player details"
          items={alerts.incomplete}
          render={(player) => player.name}
          empty="Every profile is complete."
        />
        <AlertList
          title="Import errors"
          items={alerts.importErrors}
          render={(record) => record.label || record.filename || "Import"}
          empty="No failed imports on record."
        />
      </div>

      <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
        Review player records in the{" "}
        <Link to="/players" className="text-accent hover:underline">
          player archive
        </Link>
      </p>
    </div>
  );
}