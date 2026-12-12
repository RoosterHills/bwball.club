import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/hooks/useSiteContent";
import { useAuth } from "@/lib/AuthContext";
import { SPORT_LIST } from "@/lib/sportThemes";
import { useHomePath } from "@/hooks/useHomePath";
import { useMembership } from "@/hooks/useMembership";
import { usePendingRegistrations } from "@/hooks/usePendingRegistrations";
import ClubNav from "@/components/site/ClubNav";
import InviteBadge, { InviteNavLink } from "@/components/onboarding/InviteBadge";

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
  const { isAdmin, canInvite } = useMembership();
  const { pendingCount } = usePendingRegistrations();
  const siteName = settings?.site_name || "BWBALL.CLUB";

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="shell flex h-16 items-center justify-between gap-3 sm:gap-6">
        <Link
          to={homePath}
          aria-label="Home"
          className="flex min-w-0 items-center gap-2.5 pr-1"
          onClick={() => setOpen(false)}
        >
          <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-accent text-[11px] font-semibold text-accent-foreground">
            BW
          </span>
          <span className="display truncate text-[15px] tracking-tight sm:text-[17px]">{siteName}</span>
        </Link>

        <nav className="no-scrollbar hidden min-w-0 flex-1 items-center justify-end gap-5 overflow-x-auto 2xl:flex">
          <div className="flex shrink-0 items-center gap-3.5 border-r border-border pr-5">
            {SPORT_LIST.map((sport) => (
              <NavLink
                key={sport.slug}
                to={`/${sport.slug}`}
                className={({ isActive }) =>
                  cn(
                    "eyebrow whitespace-nowrap transition-colors hover:text-foreground",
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
                    "eyebrow whitespace-nowrap transition-colors hover:text-foreground",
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
                className="eyebrow whitespace-nowrap text-foreground/55 transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {canInvite ? (
            <InviteNavLink
              pendingCount={pendingCount}
              className="hidden sm:inline-flex"
            />
          ) : null}
          <Link
            to={isAuthenticated ? "/dashboard" : "/login"}
            className="eyebrow whitespace-nowrap px-1 text-foreground/55 transition-colors hover:text-foreground"
          >
            {isAuthenticated ? "My club" : "Sign in"}
          </Link>
          <Link
            to="/schedule"
            className="hidden whitespace-nowrap border border-primary/15 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/80 transition-colors hover:border-accent hover:text-accent sm:inline-block"
          >
            This week
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-border text-foreground 2xl:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <ClubNav />

      {open ? (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-background 2xl:hidden">
          <div className="shell grid grid-cols-2 gap-x-5 gap-y-1 py-5 sm:grid-cols-3 lg:grid-cols-4">
            <div className="col-span-full grid grid-cols-2 gap-2 pb-4 sm:grid-cols-3 lg:grid-cols-4">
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
              <div className="col-span-full grid grid-cols-2 gap-x-5 border-t border-border/60 pt-1 sm:grid-cols-3 lg:grid-cols-4">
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
            {canInvite ? (
              <Link
                to="/invite"
                onClick={() => setOpen(false)}
                className="col-span-full flex items-center justify-between border-b border-border/60 py-2.5 text-sm font-medium text-accent"
              >
                <span>Invite &amp; Onboarding</span>
                <InviteBadge count={pendingCount} />
              </Link>
            ) : null}
            {isAdmin ? (
              <Link
                to="/admin?section=onboarding"
                onClick={() => setOpen(false)}
                className="col-span-full border-b border-border/60 py-2.5 text-sm font-medium text-foreground/50"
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