import { Award, Sparkles } from "lucide-react";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";

// Unlocked achievements read from the vault, and the cards they are still
// waiting for. An opportunity disappears the moment its card exists.
export default function AchievementStrip({ achievements = [], opportunities = [], next = null, playerName = "", onGenerate }) {
  const unlocked = achievements.filter((achievement) => achievement.unlocked);

  return (
    <div className="space-y-4">
      {opportunities.length ? (
        <div className="border border-accent/50 bg-accent/5 p-3.5">
          <p className="eyebrow flex items-center gap-1.5 text-accent">
            <Sparkles className="h-3 w-3" /> Ready to become a card
          </p>
          <ul className="mt-2 space-y-2">
            {opportunities.map((opportunity) => (
              <li key={opportunity.key} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] leading-snug">
                  <span className="font-semibold">{playerName}</span> unlocked:{" "}
                  <span className="font-semibold">{opportunity.label} Card</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {Math.round(opportunity.value)} {opportunity.metricLabel} in the vault
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onGenerate(opportunity)}
                  className={cn(BTN.primary, "px-3 py-1.5 text-[10px]")}
                >
                  Generate now
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {unlocked.length ? (
        <div>
          <p className="eyebrow flex items-center gap-1.5 text-muted-foreground">
            <Award className="h-3 w-3" /> Achievements earned
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {unlocked.map((achievement) => (
              <span
                key={achievement.key}
                title={`${Math.round(achievement.value)} ${achievement.metricLabel}`}
                className="border border-accent/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent"
              >
                {achievement.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {next ? (
        <div>
          <p className="flex items-baseline justify-between text-[11px] text-muted-foreground">
            <span>
              Next up: <span className="font-semibold text-foreground/80">{next.label}</span>
            </span>
            <span className="num">
              {Math.round(next.value)} / {next.threshold}
            </span>
          </p>
          <span className="mt-1 block h-1 w-full bg-border">
            <span className="block h-1 bg-accent" style={{ width: `${Math.round(next.progress * 100)}%` }} />
          </span>
        </div>
      ) : null}
    </div>
  );
}