import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatStatLabel, getStatDef } from "@/lib/statDictionary";
import { cn } from "@/lib/utils";

/**
 * Hover/tap tip for a statistic label. Shows the friendly name, GameChanger
 * code, and plain-English description without changing the storage key.
 */
export default function StatTip({
  statKey,
  category,
  mode = "friendly",
  children,
  className,
  align = "center",
  side = "top",
}) {
  const options = category ? { category } : {};
  const def = getStatDef(statKey, options);
  const label = children ?? formatStatLabel(statKey, mode, options);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex max-w-full items-center gap-0.5 border-b border-dotted border-current/35 text-left transition-colors hover:border-current/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            className
          )}
          aria-label={`What is ${def.friendlyLabel}?`}
        >
          <span className="truncate">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        className="w-64 space-y-1.5 p-3"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground">
          {def.friendlyLabel}
          {def.code ? (
            <span className="ml-1.5 font-normal normal-case tracking-normal text-muted-foreground">
              ({def.code})
            </span>
          ) : null}
        </p>
        <p className="text-[12px] leading-relaxed text-muted-foreground">{def.description}</p>
      </PopoverContent>
    </Popover>
  );
}
