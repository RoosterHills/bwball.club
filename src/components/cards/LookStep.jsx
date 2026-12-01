import { CARD_BADGES, CARD_THEME_LIST } from "@/lib/cardTemplates";
import { LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ACCENTS = [
  { label: "Theme default", value: "" },
  { label: "Athletic gold", value: "#b4841d" },
  { label: "Eagle red", value: "#b23a2f" },
  { label: "Field blue", value: "#2f6f9f" },
  { label: "Silver", value: "#b9c2ca" },
];

export default function LookStep({ draft, update }) {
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
        <p className={LABEL}>Accent color</p>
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