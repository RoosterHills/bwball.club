import { cn } from "@/lib/utils";
import SportWatermark from "@/components/sport/SportWatermark";

// The club's dual identity, blended into a dark surface: basketball eagle and
// the baseball crest, oversized and clipped by the container.
export default function ClubWatermarks({ className, opacity = 0.12 }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <SportWatermark
        sport="basketball"
        art="action"
        opacity={opacity}
        blend="screen"
        className="-left-10 top-1/2 h-[280px] w-[280px] -translate-y-1/2 sm:-left-12 sm:h-[440px] sm:w-[440px]"
      />
      {/* On a phone the band is narrower than the artwork, so the second mark
          would land on top of the first. One mark per band until there is room. */}
      <SportWatermark
        sport="baseball"
        art="hero"
        opacity={opacity * 0.85}
        blend="screen"
        className="hidden -right-16 -top-12 h-[360px] w-[360px] sm:block"
      />
    </div>
  );
}