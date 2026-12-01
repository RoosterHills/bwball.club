import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useAuth } from "@/lib/AuthContext";
import { SPORT_LIST } from "@/lib/sportThemes";
import { useHomePath } from "@/hooks/useHomePath";
import { useMembership } from "@/hooks/useMembership";
import ClubNav from "@/components/site/ClubNav";

const isInternal = (to) => String(to || "").startsWith("/");

const MEMBER_MOBILE = [
  { to: "/my-players", label: "My players" },
  { to: "/players", label: "Players" },
  { to: "/records", label: "Stats & records" },
  { to: "/cards", label: "Trading cards" },
  { to: "/dashboard", label: "My club" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { headerNav, settings } = useSiteContent();
  const { isAuthenticated } = useAuth();
  const homePath = useHomePath();
  const { isAdmin } = useMembership();
  const siteName = settings?.site_name || "BWBALL.CLUB";

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link
          to={homePath}
          aria-label="Home"
          className="flex min-w-0 items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-accent text-[11px] font-semibold text-accent-foreground">
            BW
          </span>
          <span className="display truncate text-[15px] tracking-tight sm:text-[17px]">{siteName}</span>
        </Link>

        <nav className="hidden items-center gap-6 xl:flex">
          <div className="flex items-center gap-3 border-r border-border pr-6">
            {SPORT_LIST.map((sport) => (
              <NavLink
                key={sport.slug}
                to={`/${sport.slug}`}
                className={({ isActive }) =>
                  cn(
                    "eyebrow transition-colors hover:text-foreground",
                    isActive ? "text-accent" : "text-foreground/55"
                  )
                }
              >
                {sport.name}
              </NavLink>
            ))}
          </div>
          {headerNav.map((item) =>
            isInternal(item.to) ? (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "eyebrow transition-colors hover:text-foreground",
                    isActive ? "text-foreground" : "text-foreground/55"
                  )
                }
              >
                {item.label}
              </NavLink>
            ) : (
              <a
                key={item.to}
                href={item.to}
                target="_blank"
                rel="noreferrer"
                className="eyebrow text-foreground/55 transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            to={isAuthenticated ? "/dashboard" : "/login"}
            className="eyebrow text-foreground/55 transition-colors hover:text-foreground"
          >
            {isAuthenticated ? "My club" : "Sign in"}
          </Link>
          <Link
            to="/schedule"
            className="hidden border border-primary/15 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/80 transition-colors hover:border-accent hover:text-accent sm:inline-block"
          >
            This week
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-border text-foreground xl:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <ClubNav />

      {open ? (
        <div className="border-t border-border bg-background xl:hidden">
          <div className="shell grid grid-cols-2 gap-x-4 gap-y-1 py-4">
            <div className="col-span-2 grid grid-cols-2 gap-2 pb-3">
              {SPORT_LIST.map((sport) => (
                <Link
                  key={sport.slug}
                  to={`/${sport.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 border border-border px-3 py-2 text-xs font-semibold"
                >
                  <span className="h-3 w-1 shrink-0" style={{ backgroundColor: sport.accent }} />
                  {sport.name}
                </Link>
              ))}
            </div>
            {headerNav.map((item) =>
              isInternal(item.to) ? (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "border-b border-border/60 py-2.5 text-sm font-medium",
                    pathname === item.to ? "text-accent" : "text-foreground/75"
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.to}
                  href={item.to}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  className="border-b border-border/60 py-2.5 text-sm font-medium text-foreground/75"
                >
                  {item.label}
                </a>
              )
            )}
            {isAuthenticated ? (
              <div className="col-span-2 grid grid-cols-2 gap-x-4 border-t border-border/60 pt-1">
                {MEMBER_MOBILE.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "border-b border-border/60 py-2.5 text-sm font-medium",
                      pathname === item.to ? "text-accent" : "text-foreground/75"
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
            {isAdmin ? (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="col-span-2 border-b border-border/60 py-2.5 text-sm font-medium text-foreground/50"
              >
                Command center
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}