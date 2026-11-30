import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useMembership } from "@/hooks/useMembership";

const MEMBER_LINKS = [
  { to: "/dashboard", label: "My club" },
  { to: "/teams", label: "Teams" },
  { to: "/players", label: "Players" },
  { to: "/records", label: "Records" },
  { to: "/activity", label: "Activity" },
  { to: "/cards", label: "Trading cards" },
  { to: "/gallery", label: "Gallery" },
  { to: "/schedule", label: "Schedule" },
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
    ? [MEMBER_LINKS[0], MEMBER_LINKS[1], MEMBER_LINKS[2], ...ADMIN_LINKS, ...MEMBER_LINKS.slice(3)]
    : MEMBER_LINKS;

  return (
    <div className="border-t border-border/70">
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