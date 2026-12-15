import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, HeartHandshake, UserPlus, Users } from "lucide-react";

const UserNotRegisteredError = () => {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-primary px-4 py-16 text-primary-foreground">
      <div className="stitch absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />

      <div className="relative w-full max-w-lg border border-primary-foreground/15 bg-primary-foreground/[0.04] p-8 backdrop-blur-sm sm:p-10">
        <p className="eyebrow text-accent">Big Walnut Baseball &amp; Basketball</p>
        <h1 className="display mt-3 text-3xl leading-tight sm:text-4xl">
          Welcome to the Big Walnut sports community
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-primary-foreground/75">
          This account isn&apos;t linked to BWBall.club yet. You can join the community, claim a
          player profile that coaches already created for your family, or browse public schedules
          while you get set up — 100% free.
        </p>

        <div className="mt-7 space-y-2">
          <Link
            to="/join"
            className="flex items-center justify-between gap-3 bg-accent px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-foreground transition-opacity hover:opacity-90"
          >
            <span className="inline-flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Join the Community
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/join#claim"
            className="flex items-center justify-between gap-3 border border-primary-foreground/25 px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/90 transition-colors hover:border-accent hover:text-accent"
          >
            <span className="inline-flex items-center gap-2">
              <Users className="h-4 w-4" />
              Claim Your Profile
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/schedule"
            className="flex items-center justify-between gap-3 border border-primary-foreground/25 px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/90 transition-colors hover:border-accent hover:text-accent"
          >
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              Browse Public Schedule
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 flex items-start gap-2 border-t border-primary-foreground/10 pt-5 text-xs leading-relaxed text-primary-foreground/60">
          <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>
            Already have an invite link from a coach? Open it from your email or text — it will
            bring you straight into the right onboarding path.
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserNotRegisteredError;
