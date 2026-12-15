import { NavLink } from "react-router-dom";
import {
  CalendarDays,
  IdCard,
  LayoutDashboard,
  Newspaper,
  Search,
  UserPlus,
  Users,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMembership } from "@/hooks/useMembership";

const MEMBER_TABS = [
  { to: "/dashboard", label: "Club", icon: LayoutDashboard },
  { to: "/my-players", label: "My players", icon: Users },
  { to: "/players", label: "Players", icon: Search },
  { to: "/records", label: "Stats", icon: BarChart3 },
  { to: "/cards", label: "Cards", icon: IdCard },
];

const GUEST_TABS = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/join", label: "Join", icon: UserPlus },
  { to: "/join#claim", label: "Claim", icon: Users },
  { to: "/schedule", label: "Schedule", icon: CalendarDays },
  { to: "/news", label: "News", icon: Newspaper },
];

// The primary destinations on a phone, where a menu is a place features go to
// die. Five thumb-sized targets, always in the same place.
export default function MobileTabBar() {
  const { isApproved, isLoadingAuth } = useMembership();
  const tabs = !isLoadingAuth && isApproved ? MEMBER_TABS : GUEST_TABS;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <div className="grid grid-cols-5">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={`${to}-${label}`}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex min-h-[52px] flex-col items-center justify-center gap-1 px-1 py-2 text-[9px] font-semibold uppercase tracking-[0.1em] transition-colors",
                isActive ? "text-accent" : "text-foreground/55"
              )
            }
          >
            <Icon className="h-4 w-4" strokeWidth={1.9} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
