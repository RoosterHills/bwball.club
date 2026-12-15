import { useEffect, useState } from "react";
import { ClipboardCheck, History, MailPlus, UserPlus } from "lucide-react";
import { useCollection } from "@/hooks/useSiteData";
import { cn } from "@/lib/utils";
import SendInviteTab from "@/components/onboarding/SendInviteTab";
import ReviewQueueTab from "@/components/onboarding/ReviewQueueTab";
import JoinRequestsTab from "@/components/onboarding/JoinRequestsTab";
import LifecycleAuditTab from "@/components/onboarding/LifecycleAuditTab";

export default function OnboardingPanel({ initialTab = "invites", defaultSports = null }) {
  const allowed = new Set(["invites", "joins", "queue", "lifecycle"]);
  const [tab, setTab] = useState(allowed.has(initialTab) ? initialTab : "invites");

  useEffect(() => {
    if (allowed.has(initialTab)) setTab(initialTab);
  }, [initialTab]);

  const { items: invitations, reload: reloadInvites } = useCollection("Invitation", "-created_date");
  const { items: submissions, reload: reloadSubmissions } = useCollection(
    "RegistrationSubmission",
    "-created_date"
  );
  const { items: joinRequests, reload: reloadJoins } = useCollection(
    "MembershipRequest",
    "-created_date"
  );
  const { items: players, reload: reloadPlayers } = useCollection("Player", "name");
  const { items: sports } = useCollection("Sport", "sort_order");
  const { items: auditLogs, reload: reloadAudit } = useCollection("ProgramAuditLog", "-timestamp");

  const pendingRegs = submissions.filter((s) => (s.status || "pending") === "pending").length;
  const pendingJoins = joinRequests.filter((s) => (s.status || "pending") === "pending").length;

  const reloadAll = async () => {
    await Promise.all([
      reloadInvites(),
      reloadSubmissions(),
      reloadJoins(),
      reloadPlayers(),
      reloadAudit(),
    ]);
  };

  const tabs = [
    { key: "invites", label: "Send Invitations", icon: MailPlus, count: invitations.length },
    {
      key: "joins",
      label: "Join Requests",
      icon: UserPlus,
      count: pendingJoins,
      highlight: pendingJoins > 0,
    },
    {
      key: "queue",
      label: "Registration Queue",
      icon: ClipboardCheck,
      count: pendingRegs,
      highlight: pendingRegs > 0,
    },
    { key: "lifecycle", label: "Lifecycle & Audit Trail", icon: History, count: players.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setTab(t.key);
              }}
              className={cn(
                "inline-flex items-center gap-2 border px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground/75 hover:border-accent hover:text-accent"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9px]",
                  t.highlight && !active
                    ? "bg-accent text-accent-foreground"
                    : active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                )}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "invites" ? (
        <SendInviteTab
          invitations={invitations}
          players={players}
          onReload={reloadAll}
          defaultSports={defaultSports}
        />
      ) : tab === "joins" ? (
        <JoinRequestsTab requests={joinRequests} players={players} onReload={reloadAll} />
      ) : tab === "queue" ? (
        <ReviewQueueTab
          submissions={submissions}
          players={players}
          sports={sports}
          onReload={reloadAll}
        />
      ) : (
        <LifecycleAuditTab
          players={players}
          auditLogs={auditLogs}
          onReload={reloadAll}
        />
      )}
    </div>
  );
}
