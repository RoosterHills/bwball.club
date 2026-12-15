import { Link } from "react-router-dom";
import { Search, UserPlus, Users } from "lucide-react";
import { BTN } from "@/lib/styles";

/** Warm empty state when an approved member isn't linked to an athlete or team yet. */
export default function FamilyEmptyHome({ firstName, greeting }) {
  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,hsl(var(--accent)/0.18),transparent_55%)]" />
      <div className="shell relative py-16 sm:py-20">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          {greeting}
        </p>
        <h1 className="display mt-3 max-w-xl text-4xl leading-[0.92] sm:text-5xl">
          Welcome in, {firstName}
        </h1>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-primary-foreground/70 sm:text-base">
          Follow a Big Walnut player or team to personalize your clubhouse — next game, latest
          photos, and keepsakes land right here.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link to="/players" className={BTN.accent}>
            <Search className="h-3.5 w-3.5" />
            Find a player
          </Link>
          <Link
            to="/teams"
            className="inline-flex items-center gap-2 border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
          >
            <Users className="h-3.5 w-3.5" />
            Follow a team
          </Link>
          <Link
            to="/join#claim"
            className="inline-flex items-center gap-2 border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Claim a profile
          </Link>
        </div>
      </div>
    </section>
  );
}
