import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMembership } from "@/hooks/useMembership";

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

// Primary destinations for signed-in members. Admins get the operations tools in
// the same strip, so the vault and the card archive are never hidden away.
export default function ClubNav() {
  const { isAuthenticated, isAdmin } = useMembership();

  if (!isAuthenticated) return null;

  const links = isAdmin
    ? [MEMBER_LINKS[0], MEMBER_LINKS[1], ...ADMIN_LINKS, ...MEMBER_LINKS.slice(2)]
    : MEMBER_LINKS;

  return (
    <div className="hidden border-t border-border/70 sm:block">
      <div className="shell no-scrollbar flex h-9 items-center gap-4 overflow-x-auto">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                isActive ? "text-accent" : "text-foreground/50 hover:text-foreground"
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}