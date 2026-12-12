import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMembership } from "@/hooks/useMembership";
import { usePendingRegistrations } from "@/hooks/usePendingRegistrations";
import InviteBadge from "@/components/onboarding/InviteBadge";

const MEMBER_LINKS = [
  { to: "/my-players", label: "My players" },
  { to: "/players", label: "Players" },
  { to: "/records", label: "Stats & records" },
  { to: "/cards", label: "Trading cards" },
  { to: "/teams", label: "Teams" },
  { to: "/activity", label: "Activity" },
  { to: "/gallery", label: "Gallery" },
  { to: "/schedule", label: "Schedule" },
  { to: "/dashboard", label: "My club" },
];

const ADMIN_LINKS = [
  { to: "/vault", label: "Stats vault" },
  { to: "/admin", label: "Administration" },
];

const STAFF_LINKS = [
  { to: "/invite", label: "Invite", badge: true },
  { to: "/coach", label: "Coach hub" },
];

// Primary destinations for signed-in members. Admins get the operations tools in
// the same strip, so the vault and the card archive are never hidden away.
export default function ClubNav() {
  const { isAuthenticated, isAdmin, canInvite } = useMembership();
  const { pendingCount } = usePendingRegistrations();

  if (!isAuthenticated) return null;

  let links = [...MEMBER_LINKS];
  if (canInvite) {
    links = [MEMBER_LINKS[0], MEMBER_LINKS[1], ...STAFF_LINKS, ...MEMBER_LINKS.slice(2)];
  }
  if (isAdmin) {
    const withoutDupCoach = links.filter((l) => l.to !== "/coach");
    links = [
      withoutDupCoach[0],
      withoutDupCoach[1],
      ...ADMIN_LINKS,
      ...withoutDupCoach.slice(2),
    ];
  }

  return (
    <div className="hidden border-t border-border/70 sm:block">
      <div className="shell no-scrollbar flex h-9 items-center gap-4 overflow-x-auto">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                isActive ? "text-accent" : "text-foreground/50 hover:text-foreground"
              )
            }
          >
            {item.label}
            {item.badge ? <InviteBadge count={pendingCount} /> : null}
          </NavLink>
        ))}
      </div>
    </div>
  );
}