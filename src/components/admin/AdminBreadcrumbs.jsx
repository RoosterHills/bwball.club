import { Link } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Every admin tool renders this so no workflow is a dead end: the full trail is
// clickable and the parent crumb doubles as the Back action.
export default function AdminBreadcrumbs({ items = [], className }) {
  if (!items.length) return null;
  const parent = items.length > 1 ? items[items.length - 2] : null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border pb-3",
        className
      )}
    >
      {parent ? (
        <Crumb item={parent} back />
      ) : (
        <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/60">
          {items[0].label}
        </span>
      )}

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.14em]"
      >
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 ? <ChevronRight className="h-3 w-3 text-muted-foreground/40" /> : null}
              {current ? (
                <span className="text-foreground">{item.label}</span>
              ) : (
                <Crumb item={item} />
              )}
            </span>
          );
        })}
      </nav>
    </div>
  );
}

function Crumb({ item, back }) {
  const className = cn(
    "inline-flex items-center gap-1.5 transition-colors hover:text-accent",
    back ? "font-semibold text-foreground/70" : "text-muted-foreground"
  );
  const body = (
    <>
      {back ? <ArrowLeft className="h-3.5 w-3.5" /> : null}
      {back ? `Back to ${item.label}` : item.label}
    </>
  );

  if (item.to) {
    return (
      <Link to={item.to} className={className}>
        {body}
      </Link>
    );
  }
  if (item.onClick) {
    return (
      <button type="button" onClick={item.onClick} className={className}>
        {body}
      </button>
    );
  }
  return <span className={className}>{body}</span>;
}