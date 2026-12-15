import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SPORT_LIST } from "@/lib/sportThemes";
import ClubWatermarks from "@/components/sport/ClubWatermarks";

export default function ClubHero({ siteName, authenticated, isApproved }) {
  const memberHome = authenticated && isApproved;

  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="stitch absolute inset-0 opacity-70" />
      <div className="absolute -right-32 top-1/2 h-[460px] w-[460px] -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
      <ClubWatermarks opacity={0.14} />

      <div className="shell relative grid gap-12 py-16 sm:py-20 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:py-24">
        <div>
          <p className="eyebrow text-accent">Big Walnut, Ohio · Community Program Archive</p>
          <h1 className="display mt-4 text-[3.1rem] leading-[0.9] sm:text-6xl lg:text-[4.6rem]">
            Big Walnut
            <br />
            <span className="text-accent">Ball Club</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-primary-foreground/70">
            One organization behind every team. Basketball and baseball share the same club,
            the same standard, and the same families. Join the community, claim your player
            profile, or browse the public schedule anytime.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {memberHome ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90"
                >
                  Open my club <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/schedule"
                  className="inline-flex items-center gap-2 rounded-[4px] border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
                >
                  Public Schedule
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/join"
                  className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90"
                >
                  Join the Community <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/join#claim"
                  className="inline-flex items-center gap-2 rounded-[4px] border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
                >
                  Claim Your Profile
                </Link>
                <Link
                  to="/schedule"
                  className="inline-flex items-center gap-2 rounded-[4px] border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
                >
                  Public Schedule
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="border border-primary-foreground/15 bg-primary-foreground/[0.04] p-1.5 backdrop-blur-sm">
          {SPORT_LIST.map((sport) => (
            <Link
              key={sport.slug}
              to={`/${sport.slug}`}
              className="group flex items-center gap-4 border-b border-primary-foreground/10 px-4 py-4 transition-colors last:border-0 hover:bg-primary-foreground/[0.06]"
            >
              <span className="h-11 w-1 shrink-0" style={{ backgroundColor: sport.accent }} />
              <span className="min-w-0 flex-1">
                <span className="eyebrow block text-primary-foreground/45">{sport.wordmark}</span>
                <span className="display mt-1 block text-xl leading-none">{sport.name}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-primary-foreground/35 transition-colors group-hover:text-accent" />
            </Link>
          ))}
          <div className="flex items-center justify-between px-4 py-3">
            <span className="eyebrow text-primary-foreground/40">{siteName || "BWBALL.CLUB"}</span>
            <span className="eyebrow text-primary-foreground/40">One standard</span>
          </div>
        </div>
      </div>
    </section>
  );
}
