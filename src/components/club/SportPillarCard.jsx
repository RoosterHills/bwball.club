import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import MascotArt from "@/components/basketball/MascotArt";

export default function SportPillarCard({ sport }) {
  const art = sport.art?.hero || null;

  return (
    <Link
      to={`/${sport.slug}`}
      className="group lift flex flex-col overflow-hidden border border-border bg-card"
    >
      <div
        className="relative aspect-[16/10] overflow-hidden"
        style={
          art
            ? { background: "linear-gradient(150deg,#8C1D40 0%,#3d0c19 55%,#0a0a0c 100%)" }
            : undefined
        }
      >
        {art ? (
          <>
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 10%, rgba(201,162,39,0.24), transparent 58%)",
              }}
            />
            <MascotArt
              src={art}
              alt={sport.name}
              className="absolute inset-x-0 top-0 mx-auto h-[88%] w-[72%] pt-4 transition-transform duration-700 group-hover:scale-[1.04]"
            />
          </>
        ) : (
          <Image
            src={sport.hero}
            alt={sport.name}
            fittingType="fill"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        {sport.crest ? (
          <span className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center overflow-hidden border border-white/20 bg-black/50 p-1">
            <Image src={sport.crest} alt="" fittingType="cover" className="h-full w-full object-cover" />
          </span>
        ) : null}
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