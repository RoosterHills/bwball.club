import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";
import { SPORTS } from "@/lib/sportThemes";

// Division artwork woven into a surface: oversized, low opacity, never a logo plate.
// art: hero (dunk / crest), action (dribble / crest), alt (supporting eagle / crest)
export default function SportWatermark({
  sport = null,
  art = "action",
  src = null,
  className,
  opacity = 0.1,
  blend = "normal",
}) {
  const resolved = src || SPORTS[sport]?.art?.[art] || null;
  if (!resolved) return null;

  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none absolute select-none", className)}
      style={{ opacity, mixBlendMode: blend }}
    >
      <Image src={resolved} alt="" fittingType="fit" className="h-full w-full object-contain" />
    </span>
  );
}