import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

// Tap-to-toggle tag chips. Members never type a tag: they pick from the album's
// list, which staff maintain.
export default function TagPicker({ tags = [], selected = [], onChange, disabled }) {
  if (!tags.length) return null;

  const toggle = (label) =>
    onChange(
      selected.includes(label)
        ? selected.filter((value) => value !== label)
        : [...selected, label]
    );

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((label) => {
        const on = selected.includes(label);
        return (
          <button
            key={label}
            type="button"
            onClick={() => toggle(label)}
            disabled={disabled}
            aria-pressed={on}
            className={cn(
              "flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50",
              on
                ? "border-accent bg-accent/10 text-accent"
                : "border-border text-foreground/70 hover:border-accent"
            )}
          >
            {on ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 opacity-40" />}
            {label}
          </button>
        );
      })}
    </div>
  );
}