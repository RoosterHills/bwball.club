import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SportMark from "@/components/sport/SportMark";

export default function SportPillarCard({ sport }) {
  return (
    <Link
      to={`/${sport.slug}`}
      className="group lift flex flex-col overflow-hidden border border-border bg-card"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <SportMark
          mark={sport.mark}
          className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="eyebrow" style={{ color: sport.accent }}>
            {sport.wordmark}
          </p>
          <h3 className="display mt-2 text-[1.7rem] leading-[1.02] text-white sm:text-3xl">
            {sport.headline}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm leading-relaxed text-muted-foreground">{sport.blurb}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {sport.tags.map((tag) => (
            <span
              key={tag}
              className="border px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em]"
              style={{ borderColor: `${sport.accent}66`, color: sport.primary }}
            >
              {tag}
            </span>
          ))}
        </div>
        <span
          className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: sport.primary }}
        >
          {sport.cta}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}