import { useEffect, useState } from "react";
import { ClipboardCheck, History, MailPlus } from "lucide-react";
import { useCollection } from "@/hooks/useSiteData";
import { cn } from "@/lib/utils";
import SendInviteTab from "@/components/onboarding/SendInviteTab";
import ReviewQueueTab from "@/components/onboarding/ReviewQueueTab";
import LifecycleAuditTab from "@/components/onboarding/LifecycleAuditTab";

export default function OnboardingPanel({ initialTab = "invites", defaultSports = null }) {
  const [tab, setTab] = useState(initialTab === "queue" || initialTab === "lifecycle" ? initialTab : "invites");

  useEffect(() => {
    if (initialTab === "queue" || initialTab === "lifecycle" || initialTab === "invites") {
      setTab(initialTab);
    }
  }, [initialTab]);

  const { items: invitations, reload: reloadInvites } = useCollection("Invitation", "-created_date");
  const { items: submissions, reload: reloadSubmissions } = useCollection(
    "RegistrationSubmission",
    "-created_date"
  );
  const { items: players, reload: reloadPlayers } = useCollection("Player", "name");
  const { items: sports } = useCollection("Sport", "sort_order");
  const { items: auditLogs, reload: reloadAudit } = useCollection("ProgramAuditLog", "-timestamp");

  const pendingCount = submissions.filter((s) => (s.status || "pending") === "pending").length;

  const reloadAll = async () => {
    await Promise.all([reloadInvites(), reloadSubmissions(), reloadPlayers(), reloadAudit()]);
  };

  const tabs = [
    { key: "invites", label: "Send Invitations", icon: MailPlus, count: invitations.length },
    { key: "queue", label: "Review Queue", icon: ClipboardCheck, count: pendingCount, highlight: pendingCount > 0 },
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
          onReload={reloadAll}
          defaultSports={defaultSports}
        />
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
