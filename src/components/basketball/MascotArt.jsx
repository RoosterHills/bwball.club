import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

// Transparent BW Basketball eagle artwork. Sizing comes from the className box;
// the artwork always fits inside it without cropping.
export default function MascotArt({ src, alt = "", className, glow = false, glowColor = "#C9A227", blend = null }) {
  if (!src) return null;

  return (
    <span className={cn("pointer-events-none relative block", className)}>
      {glow ? (
        <span
          aria-hidden="true"
          className="absolute inset-[10%] rounded-full blur-3xl"
          style={{ background: glowColor, opacity: 0.3 }}
        />
      ) : null}
      <Image
        src={src}
        alt={alt}
        fittingType="fit"
        className={cn(
          "relative h-full w-full object-contain drop-shadow-[0_26px_44px_rgba(0,0,0,0.45)]",
          blend === "screen" && "mix-blend-screen"
        )}
      />
    </span>
  );
}