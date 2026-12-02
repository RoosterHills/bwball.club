import { Image } from "@/components/ui/image";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

// The batch as thumbnails. The badge on each one is how many athletes it is
// already tagged with; tap a photo to tag it by hand.
export default function PhotoBatchGrid({ items, activeKey, onSelect, onRemove, disabled }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <div
            key={item.key}
            className={cn(
              "relative aspect-square overflow-hidden border bg-secondary",
              active ? "border-accent ring-1 ring-accent" : "border-border"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(active ? "" : item.key)}
              aria-label={`Tag ${item.file.name}`}
              className="h-full w-full"
            >
              <Image
                src={item.preview}
                alt={item.file.name}
                fittingType="fill"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 border border-primary-foreground/20 bg-primary/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-primary-foreground">
                {item.players.length} tagged
              </span>
              {item.card_candidate ? (
                <span className="absolute bottom-1 right-1 bg-accent px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-accent-foreground">
                  Card
                </span>
              ) : null}
            </button>
            {!disabled ? (
              <button
                type="button"
                onClick={() => onRemove(item.key)}
                aria-label={`Remove ${item.file.name}`}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-primary/80 text-primary-foreground transition-colors hover:bg-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}