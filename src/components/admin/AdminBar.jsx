import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronDown, ShieldCheck } from "lucide-react";
import { useMembership } from "@/hooks/useMembership";
import { VIEW_AS, useViewAs, viewAsOption } from "@/hooks/useViewAs";

// A thin operations strip for administrators. The club experience stays the
// front door; this keeps the office one click away without taking it over.
export default function AdminBar() {
  const { isAdmin } = useMembership();
  const { viewAs, setViewAs } = useViewAs();
  const navigate = useNavigate();

  if (!isAdmin) return null;

  const preview = viewAs !== "admin";

  const change = (key) => {
    setViewAs(key);
    navigate(viewAsOption(key).home);
  };

  return (
    <div className="bg-primary text-primary-foreground">
      <div className="shell flex h-9 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span className="eyebrow shrink-0 text-primary-foreground/60">Club operations</span>
          <span className="hidden h-3 w-px shrink-0 bg-primary-foreground/20 sm:block" />
          <span className="hidden shrink-0 text-[10px] uppercase tracking-[0.16em] text-primary-foreground/35 sm:inline">
            View as
          </span>
          <label className="relative flex items-center">
            <select
              value={viewAs}
              onChange={(event) => change(event.target.value)}
              className="appearance-none bg-transparent pr-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground outline-none [&>option]:bg-primary [&>option]:text-primary-foreground"
            >
              {VIEW_AS.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-primary-foreground/50" />
          </label>
          {preview ? (
            <span className="hidden shrink-0 border border-accent/40 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent sm:inline">
              Preview
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {preview ? (
            <button
              type="button"
              onClick={() => change("admin")}
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/55 transition-colors hover:text-accent"
            >
              Exit
            </button>
          ) : null}
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/80 transition-colors hover:text-accent"
          >
            Command center <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}