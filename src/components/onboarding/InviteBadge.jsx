import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export default function InviteBadge({ count = 0, className = "" }) {
  if (!count) return null;
  return (
    <span
      className={cn(
        "inline-flex min-w-[1.15rem] items-center justify-center rounded-full bg-accent px-1.5 py-0.5 font-mono text-[9px] font-bold leading-none text-accent-foreground",
        className
      )}
      aria-label={`${count} pending registrations`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function InviteNavLink({
  to = "/invite",
  pendingCount = 0,
  onClick,
  className = "",
  label = "Invite",
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap border border-accent bg-accent px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-foreground transition-opacity hover:opacity-90",
        className
      )}
    >
      {label}
      <InviteBadge count={pendingCount} />
    </Link>
  );
}
