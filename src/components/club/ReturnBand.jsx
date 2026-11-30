import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { fmtDate, fmtTime } from "@/lib/format";

export default function ReturnBand({ user, status, teams = [], nextEvent }) {
  const firstName = (user?.full_name || "").trim().split(" ")[0] || "there";
  const team = teams[0];
  const pending = status === "pending";

  return (
    <div className="border-b border-border bg-card">
      <div className="shell flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="flex items-center gap-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <div>
            <p className="eyebrow text-muted-foreground">Welcome back</p>
            <p className="mt-1 text-sm font-semibold">
              {firstName}
              {team ? (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {[team.age_group, team.name].filter(Boolean).join(" ")}
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {pending
                ? "Your membership is still awaiting approval."
                : nextEvent
                  ? `Next up: ${nextEvent.title} · ${fmtDate(nextEvent.start)}, ${fmtTime(nextEvent.start)}`
                  : "Nothing on your calendar yet."}
            </p>
          </div>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Open my club <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}