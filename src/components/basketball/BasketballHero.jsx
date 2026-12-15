import { Link } from "react-router-dom";
import { CalendarDays, ClipboardList } from "lucide-react";
import MascotArt from "./MascotArt";

// Basketball landing hero: cardinal-to-black fade, court markings, and the
// dunking eagle as the primary artwork. No photography.
export default function BasketballHero({ sport }) {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(155deg, var(--brand-primary) 0%, #4d0f1f 40%, #140608 74%, #08080a 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 76% 40%, rgba(201,162,39,0.22), transparent 46%), radial-gradient(circle at 6% 0%, rgba(255,255,255,0.07), transparent 38%)",
        }}
      />
      <div className="stitch absolute inset-0 opacity-25" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 top-1/2 hidden h-[540px] w-[540px] -translate-y-1/2 rounded-full border border-white/10 lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 top-1/2 hidden h-[330px] w-[330px] -translate-y-1/2 rounded-full border border-[#C9A227]/25 lg:block"
      />

      <div className="shell relative grid gap-8 py-14 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
        <div>
          <Link
            to="/"
            className="eyebrow inline-flex items-center gap-2 text-white/55 transition-colors hover:text-[#C9A227]"
          >
            ← Big Walnut Ball Club
          </Link>

          <p className="eyebrow mt-6 text-[#C9A227]">{sport.eyebrow}</p>
          <h1 className="display mt-4 max-w-xl text-[2.7rem] leading-[0.9] text-white sm:text-6xl lg:text-[4.2rem]">
            {sport.headline}
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/65">{sport.intro}</p>

          <div className="mt-8 flex flex-wrap gap-2">
            <Link
              to="/enrollment"
              className="inline-flex items-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#141414]"
              style={{ backgroundColor: "var(--brand-accent)" }}
            >
              <ClipboardList className="h-3.5 w-3.5" /> Season enrollment
            </Link>
            <Link
              to="/schedule"
              className="inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 transition-colors hover:border-[#C9A227] hover:text-[#C9A227]"
            >
              <CalendarDays className="h-3.5 w-3.5" /> Schedule
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
            {sport.tags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="relative">
          <MascotArt
            src={sport.art.hero}
            alt="BW Basketball eagle"
            glow
            glowColor="rgba(201,162,39,0.45)"
            className="mx-auto h-[300px] w-full max-w-[460px] sm:h-[400px] lg:h-[500px]"
          />
          <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
            Families welcome · One standard
          </p>
        </div>
      </div>
    </section>
  );
}