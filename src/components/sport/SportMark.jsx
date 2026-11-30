import MascotArt from "@/components/basketball/MascotArt";
import { cn } from "@/lib/utils";

// Renders a sport's division mark. Basketball uses its transparent eagle art
// full-bleed; baseball sets the crest inside a gold-hairline plaque on the field.
export default function SportMark({ mark, className, alt = "", bare = false }) {
  if (!mark?.src) return null;

  const isCrest = mark.mode === "crest";

  const art = isCrest ? (
    <span
      className="flex h-[88%] w-[88%] items-center justify-center border bg-black/50 p-1.5"
      style={{ borderColor: `${mark.frame || "#C8A04A"}59` }}
    >
      <MascotArt src={mark.src} alt={alt} className="h-full w-full" />
    </span>
  ) : (
    <MascotArt src={mark.src} alt={alt} className="h-full w-full p-3" />
  );

  if (bare) {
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