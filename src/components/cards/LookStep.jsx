import { Loader2, Sparkles } from "lucide-react";
import { CARD_BADGES, CARD_THEME_LIST } from "@/lib/cardTemplates";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ACCENTS = [
  { label: "Theme default", value: "" },
  { label: "Athletic gold", value: "#b4841d" },
  { label: "Eagle red", value: "#b23a2f" },
  { label: "Field blue", value: "#2f6f9f" },
  { label: "Emerald", value: "#1f7a4c" },
  { label: "Chrome silver", value: "#b9c2ca" },
];

export default function LookStep({ draft, update, onDraftFact, draftingFact }) {
  const badges = draft.badges || [];

  const toggleBadge = (badge) => {
    if (badges.includes(badge)) {
      update({ badges: badges.filter((item) => item !== badge) });
      return;
    }
    if (badges.length >= 3) return;
    update({ badges: [...badges, badge] });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className={LABEL}>Card theme</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CARD_THEME_LIST.map((theme) => (
            <button
              key={theme.key}
              type="button"
              onClick={() => update({ theme: theme.key })}
              className={cn(
                "border p-2 text-left transition-colors",
                draft.theme === theme.key ? "border-accent bg-accent/10" : "border-border hover:border-accent/60"
              )}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className="h-3 w-3 shrink-0 border"
                  style={{ background: theme.surface, borderColor: theme.rule }}
                />
                <span className="h-3 w-3 shrink-0" style={{ background: theme.accent }} />
              </span>
              <span className="mt-1.5 block text-[11px] font-semibold leading-tight">{theme.label}</span>
              <span className="mt-0.5 block text-[10px] leading-snug text-muted-foreground">{theme.note}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grounded creative inputs */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="card-grad-year" className={LABEL}>
            Graduation year / class
          </label>
          <input
            id="card-grad-year"
            type="text"
            maxLength={10}
            placeholder="e.g. 2029"
            value={draft.grad_year || ""}
            onChange={(event) => update({ grad_year: event.target.value })}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="card-headline" className={LABEL}>
            Custom headline / tagline
          </label>
          <input
            id="card-headline"
            type="text"
            maxLength={42}
            placeholder="e.g. Big Walnut Eagles · Spring '26"
            value={draft.headline || ""}
            onChange={(event) => update({ headline: event.target.value })}
            className={INPUT}
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="card-back-fact" className={LABEL}>
            Back player fact / season highlight
          </label>
          {onDraftFact ? (
            <button
              type="button"
              onClick={onDraftFact}
              disabled={draftingFact}
              className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
            >
              {draftingFact ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              Draft Fact with AI Coach
            </button>
          ) : null}
        </div>
        <textarea
          id="card-back-fact"
          rows={3}
          maxLength={320}
          placeholder="1–3 sentences printed on the landscape back below the stat table..."
          value={draft.back_fact || ""}
          onChange={(event) => update({ back_fact: event.target.value })}
          className={cn(INPUT, "mt-1.5 min-h-[76px] resize-y")}
        />
      </div>

      <div>
        <p className={LABEL}>Achievement badges · up to three</p>
        <div className="flex flex-wrap gap-1.5">
          {CARD_BADGES.map((badge) => (
            <button
              key={badge}
              type="button"
              onClick={() => toggleBadge(badge)}
              className={cn(
                "border px-2 py-1 text-[10px] uppercase tracking-[0.1em] transition-colors",
                badges.includes(badge)
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-foreground/65 hover:border-accent"
              )}
            >
              {badge}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={LABEL}>Accent / foil trim color</p>
        <div className="flex flex-wrap gap-2">
          {ACCENTS.map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => update({ accent_color: option.value })}
              title={option.label}
              aria-label={option.label}
              className={cn(
                "h-7 w-7 border-2 transition-colors",
                draft.accent_color === option.value ? "border-accent" : "border-border hover:border-accent/60"
              )}
              style={{ background: option.value || "linear-gradient(135deg, #1c1c1c, #4a4a4a)" }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
