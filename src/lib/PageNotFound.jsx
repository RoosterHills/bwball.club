import { Link, useLocation } from "react-router-dom";

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.replace(/^\//, "") || "home";

  return (
    <div className="min-h-[70vh] bg-background">
      <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,hsl(var(--accent)/0.28),transparent_55%)]" />
        <div className="shell relative py-14 sm:py-20 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
            BWBall.club
          </p>
          <h1 className="display mt-3 text-5xl leading-none sm:text-6xl">Page not found</h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-primary-foreground/70">
            We couldn&apos;t find{" "}
            <span className="text-accent">&ldquo;{pageName}&rdquo;</span> in the clubhouse. Try the
            homepage, join link, or public schedule.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-foreground"
            >
              Back home
            </Link>
            <Link
              to="/join"
              className="border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
            >
              Join the club
            </Link>
            <Link
              to="/schedule"
              className="border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
            >
              Public schedule
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
