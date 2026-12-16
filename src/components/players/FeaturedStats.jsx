import StatTip from "@/components/stats/StatTip";
import { buildCareer, categoryFor } from "@/lib/stats";

export const favoriteKeys = (player) =>
  String(player?.favorite_stats || "")
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);

/** Soft gold strip of the athlete's chosen numbers — no admin chrome. */
export default function FeaturedStats({ player, stats = [] }) {
  const career = buildCareer(stats);
  const featured = favoriteKeys(player)
    .map((key) => career.find((entry) => entry.key === key))
    .filter(Boolean);

  if (!featured.length) return null;

  return (
    <section className="border-b border-border bg-primary text-primary-foreground">
      <div className="shell flex flex-wrap items-baseline gap-x-8 gap-y-4 py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          This season&apos;s pulse
        </p>
        {featured.map((entry) => (
          <div key={entry.key}>
            <p className="text-[9px] uppercase tracking-[0.12em] text-primary-foreground/55">
              <StatTip
                statKey={entry.key}
                category={entry.category || categoryFor(entry.key)}
                mode="short"
                className="text-[9px] uppercase tracking-[0.12em] text-primary-foreground/55"
              />
            </p>
            <p className="num mt-0.5 text-xl font-semibold leading-none">{entry.formatted}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
