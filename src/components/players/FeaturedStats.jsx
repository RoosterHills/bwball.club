import { buildCareer } from "@/lib/stats";

export const favoriteKeys = (player) =>
  String(player?.favorite_stats || "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);

// The player's chosen numbers, always at the top of the profile.
export default function FeaturedStats({ player, stats = [], canEdit, onEdit }) {
  const career = buildCareer(stats);
  const featured = favoriteKeys(player)
    .map((key) => career.find((entry) => entry.key === key))
    .filter(Boolean);

  if (!featured.length && !canEdit) return null;

  return (
    <section className="border-y border-border bg-primary text-primary-foreground">
      <div className="shell flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex flex-wrap items-baseline gap-x-7 gap-y-3">
          <p className="eyebrow text-accent">Featured statistics</p>
          {featured.length ? (
            featured.map((entry) => (
              <div key={entry.key}>
                <p className="text-[9px] uppercase tracking-[0.12em] text-primary-foreground/60">
                  {entry.metric?.short || entry.label}
                </p>
                <p className="num mt-0.5 text-lg font-semibold leading-none">{entry.formatted}</p>
              </div>
            ))
          ) : (
            <p className="text-xs text-primary-foreground/70">
              No featured statistics chosen yet.
            </p>
          )}
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
          >
            {featured.length ? "Change featured stats" : "Choose featured stats"}
          </button>
        ) : null}
      </div>
    </section>
  );
}