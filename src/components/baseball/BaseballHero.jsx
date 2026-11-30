import { Link } from "react-router-dom";
import { CalendarDays, ClipboardList } from "lucide-react";
import SportMark from "@/components/sport/SportMark";

// Baseball landing hero: navy-to-black field, gold hairlines, and the club crest
// as the only artwork. Built to feel established rather than loud.
export default function BaseballHero({ sport }) {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(160deg, var(--brand-primary) 0%, #0a1a26 46%, #05080a 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 80% 22%, rgba(200,160,74,0.20), transparent 52%), radial-gradient(circle at 4% 100%, rgba(255,255,255,0.05), transparent 40%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #ffffff 0 1px, transparent 1px 18px)",
        }}
      />
      <div className="stitch absolute inset-0 opacity-20" />

      <div className="shell relative grid gap-10 py-14 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:py-20">
        <div>
          <Link
            to="/"
            className="eyebrow inline-flex items-center gap-2 text-white/55 transition-colors hover:text-[#C8A04A]"
          >
            ← Big Walnut Ball Club
          </Link>

          <div className="mt-7 h-px w-14 bg-[#C8A04A]" />
          <p className="eyebrow mt-4 text-[#C8A04A]">{sport.eyebrow}</p>
          <h1 className="display mt-4 max-w-xl text-[2.6rem] leading-[0.92] text-white sm:text-5xl lg:text-[3.9rem]">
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
              className="inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85 transition-colors hover:border-[#C8A04A] hover:text-[#C8A04A]"
            >
              <CalendarDays className="h-3.5 w-3.5" /> Schedule
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5">
            {sport.tags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40"
              >
                {tag}
              </span>
            ))}
            <span className="eyebrow text-white/25">Invitation only</span>
          </div>
        </div>

        <div className="relative">
          <SportMark
            mark={sport.mark}
            alt="BW Baseball crest"
            className="mx-auto aspect-square w-full max-w-[430px] border border-white/10"
          />
          <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
            Big Walnut Baseball · One standard
          </p>
        </div>
      </div>
    </section>
  );
}