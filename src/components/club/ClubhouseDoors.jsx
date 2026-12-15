import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SportMark from "@/components/sport/SportMark";
import { SPORT_LIST } from "@/lib/sportThemes";

/** Dual full-bleed sport doorways — atmosphere, not brochure cards. */
export default function ClubhouseDoors() {
  return (
    <section className="grid md:grid-cols-2">
      {SPORT_LIST.map((sport) => (
        <Link
          key={sport.slug}
          to={`/${sport.slug}`}
          className="group relative min-h-[52vh] overflow-hidden bg-primary text-primary-foreground sm:min-h-[58vh]"
        >
          <div className="absolute inset-0 opacity-90 transition-transform duration-700 group-hover:scale-[1.04]">
            <SportMark mark={sport.mark} className="h-full w-full" />
          </div>
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, transparent 20%, ${sport.primary}cc 78%, #0a0a0c 100%)`,
            }}
          />
          <div className="relative flex h-full min-h-[52vh] flex-col justify-end p-8 sm:min-h-[58vh] sm:p-10 lg:p-12">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: sport.accent }}
            >
              {sport.wordmark}
            </p>
            <h2 className="display mt-3 max-w-sm text-4xl leading-[0.92] sm:text-5xl">
              {sport.name}
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
              {sport.blurb}
            </p>
            <span
              className="mt-6 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-transform group-hover:translate-x-1"
              style={{ color: sport.accent }}
            >
              Enter {sport.name.toLowerCase()} <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </Link>
      ))}
    </section>
  );
}
