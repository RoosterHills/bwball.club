import MascotArt from "@/components/basketball/MascotArt";
import { cn } from "@/lib/utils";

// Renders a sport's division mark. The artwork always sits bare on whatever
// surface it is placed on — no plates, frames or backing boxes, ever.
export default function SportMark({ mark, className, alt = "", bare = false }) {
  if (!mark?.src) return null;

  const isCrest = mark.mode === "crest";

  const art = (
    <MascotArt
      src={mark.src}
      alt={alt}
      className={isCrest ? "h-full w-full" : "h-full w-full p-3"}
    />
  );

  // A crest never sits on a plate or field of its own — it blends into the surface.
  if (bare || isCrest) {
    return <span className={cn("relative flex items-center justify-center", className)}>{art}</span>;
  }

  return (
    <span
      className={cn("relative flex items-center justify-center overflow-hidden", className)}
      style={{ background: mark.bg }}
    >
      {art}
    </span>
  );
}