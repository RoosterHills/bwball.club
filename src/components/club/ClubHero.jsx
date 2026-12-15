import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import fieldBg from "@/assets/card-assets/baseball-field-bg.jpg";

/**
 * Cinematic clubhouse door — full-bleed atmosphere, brand at hero scale,
 * one sentence, one primary CTA. Sports and schedule live below the fold.
 */
export default function ClubHero({ authenticated, isApproved }) {
  const memberHome = authenticated && isApproved;

  return (
    <section className="club-hero relative min-h-[88vh] overflow-hidden bg-primary text-primary-foreground sm:min-h-[92vh]">
      <img
        src={fieldBg}
        alt=""
        aria-hidden="true"
        className="club-hero__bg absolute inset-0 h-full w-full object-cover object-center opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/75 to-primary/40" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,hsl(var(--accent)/0.22),transparent_50%)]" />

      <div className="shell relative flex min-h-[88vh] flex-col justify-end pb-14 pt-28 sm:min-h-[92vh] sm:pb-20 sm:pt-32">
        <p className="club-hero__rise text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
          Sunbury · Community program archive
        </p>

        <h1 className="club-hero__rise club-hero__rise--2 display mt-5 max-w-4xl text-[3.6rem] leading-[0.86] sm:text-7xl lg:text-[5.6rem]">
          Big Walnut
          <br />
          <span className="text-accent">Ball Club</span>
        </h1>

        <p className="club-hero__rise club-hero__rise--3 mt-6 max-w-md text-sm leading-relaxed text-primary-foreground/75 sm:text-base">
          The permanent home for our basketball and baseball families — seasons, photos, and
          trading cards kept like a yearbook you can open anytime.
        </p>

        <div className="club-hero__rise club-hero__rise--4 mt-9 flex flex-wrap items-center gap-4">
          {memberHome ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 bg-accent px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90"
              >
                Open my club <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/schedule"
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/65 transition-colors hover:text-accent"
              >
                Public schedule
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/join"
                className="inline-flex items-center gap-2 bg-accent px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90"
              >
                Step inside <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/join#claim"
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/65 transition-colors hover:text-accent"
              >
                Claim a player profile
              </Link>
            </>
          )}
        </div>
      </div>

      <style>{`
        .club-hero__bg {
          transform: scale(1.05);
        }
        @media (prefers-reduced-motion: no-preference) {
          .club-hero__bg {
            animation: club-ken 28s ease-in-out infinite alternate;
          }
          .club-hero__rise {
            animation: club-rise 0.75s ease-out both;
          }
          .club-hero__rise--2 { animation-delay: 0.08s; }
          .club-hero__rise--3 { animation-delay: 0.16s; }
          .club-hero__rise--4 { animation-delay: 0.24s; }
        }
        @keyframes club-ken {
          from { transform: scale(1.05); }
          to { transform: scale(1.12) translate3d(-1.5%, -1%, 0); }
        }
        @keyframes club-rise {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
}
