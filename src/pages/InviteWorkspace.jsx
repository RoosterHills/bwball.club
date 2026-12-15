import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import OnboardingPanel from "@/admin/OnboardingPanel";
import { usePendingRegistrations } from "@/hooks/usePendingRegistrations";
import { BTN } from "@/lib/styles";

export default function InviteWorkspace() {
  const [params] = useSearchParams();
  const rawTab = params.get("tab") || "invites";
  const initialTab =
    rawTab === "access" || rawTab === "joins" || rawTab === "join"
      ? "joins"
      : rawTab === "queue" || rawTab === "lifecycle"
        ? rawTab
        : "invites";
  const sport = String(params.get("sport") || "").toLowerCase();
  const defaultSports = sport === "basketball" || sport === "baseball" ? [sport] : null;
  const { pendingCount } = usePendingRegistrations();

  return (
    <div className="min-h-screen bg-secondary/30">
      <section className="border-b border-border bg-primary text-primary-foreground">
        <div className="shell flex flex-wrap items-end justify-between gap-4 py-10 sm:py-12">
          <div>
            <p className="eyebrow text-accent">Invite &amp; Onboarding</p>
            <h1 className="display mt-2 text-3xl sm:text-4xl">
              Invitations, Join Requests &amp; Registration
            </h1>
            <p className="mt-2 max-w-xl text-sm text-primary-foreground/65">
              Send Claim Account or program invites, approve community join requests in seconds, and
              review family registrations — all in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingCount > 0 ? (
              <span className="rounded-[3px] border border-accent bg-accent px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent-foreground">
                {pendingCount} pending review
              </span>
            ) : null}
            <Link to="/coach" className={BTN.ghost}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Coach hub
            </Link>
          </div>
        </div>
      </section>

      <div className="shell py-8">
        <OnboardingPanel initialTab={initialTab} defaultSports={defaultSports} />
      </div>
    </div>
  );
}
