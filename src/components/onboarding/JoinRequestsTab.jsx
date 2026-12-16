import { useMemo, useState } from "react";
import {
  Check,
  Loader2,
  Mail,
  MessageSquare,
  Pencil,
  Search,
  UserX,
  X,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { fmtClubDateTime } from "@/lib/dateTime";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { ACCESS_LABELS } from "@/hooks/useMembership";
import { findDuplicatePlayers } from "@/lib/onboarding";

const COMMUNITY_LABELS = {
  player: "Player",
  parent_guardian: "Parent / Guardian",
  grandparent: "Grandparent / Family",
  family_member: "Family Member",
  coach: "Coach",
  alumni: "Alumni / Supporter",
  fan_supporter: "Fan / Supporter",
  other: "Other",
};

const RELATIONSHIP_LABELS = {
  player: "Player",
  parent: "Parent",
  grandparent: "Grandparent",
  family_friend: "Family Friend",
  coach: "Coach",
  other: "Other",
};

const STATUS_STYLE = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
  denied: "border-red-500/40 bg-red-500/10 text-red-700",
};

const GRANT_LEVELS = ["player", "parent", "coach", "fan", "team_admin"];

const COMMUNITY_TO_LEVEL = {
  player: "player",
  parent_guardian: "parent",
  grandparent: "parent",
  family_member: "parent",
  coach: "coach",
  alumni: "fan",
  fan_supporter: "fan",
  other: "fan",
};

function defaultGrant(request) {
  return (
    request.requested_level ||
    COMMUNITY_TO_LEVEL[request.community_role] ||
    "parent"
  );
}

function fmtWhen(val) {
  return fmtClubDateTime(val) || "—";
}

export default function JoinRequestsTab({
  requests = [],
  players = [],
  onReload,
}) {
  const { toast } = useToast();
  const [filter, setFilter] = useState("pending");
  const [busyId, setBusyId] = useState("");
  const [grant, setGrant] = useState({});
  const [messaging, setMessaging] = useState(null);
  const [messageBody, setMessageBody] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const visible = useMemo(
    () =>
      filter === "all"
        ? requests
        : requests.filter((r) => (r.status || "pending") === filter),
    [requests, filter]
  );

  const grantFor = (request) => grant[request.id] || defaultGrant(request);

  const approve = async (request) => {
    setBusyId(request.id);
    try {
      const accessLevel = grantFor(request);
      const res = await base44.functions.invoke("programOnboarding", {
        action: "approve_join_request",
        request_id: request.id,
        access_level: accessLevel,
      });
      if (res.data?.error) {
        toast({ title: "Could not approve", description: res.data.error, variant: "destructive" });
        return;
      }

      const accountExists = Boolean(res.data?.account_exists);
      try {
        await base44.functions.invoke("sendBrandedEmail", {
          subject: "Welcome to BWBall.club — you're approved",
          body: [
            `Hi ${request.name || "there"},`,
            "",
            "Welcome to BWBall.club! Your join request was approved.",
            accountExists
              ? "Sign in with this email anytime for schedules, photos, stats, trading cards, and program history."
              : "Create your free account with this same email at https://bwball.club/register — once you verify, your access unlocks automatically.",
            "",
            "100% free — no cost to participate.",
            "",
            "— Big Walnut Baseball & Basketball",
          ].join("\n"),
          recipients: [request.email],
        });
      } catch {
        // Non-blocking — approval already succeeded
      }

      toast({
        title: "Approved",
        description: accountExists
          ? `${request.email} as ${ACCESS_LABELS[accessLevel] || accessLevel}`
          : `${request.email} — they'll unlock when they register`,
      });
      await onReload?.();
    } catch (err) {
      toast({
        title: "Could not approve",
        description: err?.response?.data?.error || err?.message,
        variant: "destructive",
      });
    } finally {
      setBusyId("");
    }
  };

  const updateAccess = async (request) => {
    setBusyId(request.id);
    try {
      const accessLevel = grantFor(request);
      const res = await base44.functions.invoke("programOnboarding", {
        action: "update_approved_join_access",
        request_id: request.id,
        access_level: accessLevel,
      });
      if (res.data?.error) {
        toast({ title: "Could not update role", description: res.data.error, variant: "destructive" });
        return;
      }
      toast({
        title: "Role updated",
        description: `${request.email} → ${ACCESS_LABELS[accessLevel] || accessLevel}`,
      });
      await onReload?.();
    } catch (err) {
      toast({
        title: "Could not update role",
        description: err?.response?.data?.error || err?.message,
        variant: "destructive",
      });
    } finally {
      setBusyId("");
    }
  };

  const deny = async (request) => {
    setBusyId(request.id);
    try {
      const res = await base44.functions.invoke("programOnboarding", {
        action: "deny_join_request",
        request_id: request.id,
      });
      if (res.data?.error) {
        toast({ title: "Could not deny", description: res.data.error, variant: "destructive" });
        return;
      }
      toast({ title: "Denied", description: request.email });
      await onReload?.();
    } catch (err) {
      toast({
        title: "Could not deny",
        description: err?.response?.data?.error || err?.message,
        variant: "destructive",
      });
    } finally {
      setBusyId("");
    }
  };

  const sendMessage = async () => {
    if (!messaging?.email || !messageBody.trim()) {
      toast({ title: "Write a short message first", variant: "destructive" });
      return;
    }
    setSendingMsg(true);
    try {
      const res = await base44.functions.invoke("sendBrandedEmail", {
        subject: "Message from Big Walnut Ball Club",
        body: messageBody.trim(),
        recipients: [messaging.email],
      });
      if (res.data?.error) {
        toast({ title: "Could not send message", description: res.data.error, variant: "destructive" });
        return;
      }
      await base44.entities.ProgramAuditLog.create({
        timestamp: new Date().toISOString(),
        actor_email: "",
        actor_name: "",
        action: "Join Request Messaged",
        player_id: messaging.follow_player_id || "",
        player_name: messaging.follow_label || messaging.name || "",
        notes: `Messaged ${messaging.email} about join request.`,
      }).catch(() => {});
      toast({ title: "Message sent", description: messaging.email });
      setMessaging(null);
      setMessageBody("");
    } catch (err) {
      toast({
        title: "Could not send message",
        description: err?.response?.data?.error || err?.message,
        variant: "destructive",
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const roleSelect = (request) => (
    <label className="block max-w-[220px]">
      <span className="eyebrow text-muted-foreground/70">
        {(request.status || "pending") === "approved" ? "Edit role" : "Grant as"}
      </span>
      <select
        value={grantFor(request)}
        onChange={(e) =>
          setGrant((prev) => ({ ...prev, [request.id]: e.target.value }))
        }
        className={`mt-1 ${INPUT}`}
      >
        {GRANT_LEVELS.map((level) => (
          <option key={level} value={level}>
            {ACCESS_LABELS[level] || level}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-5">
      <div className="border border-border bg-card p-5">
        <p className="eyebrow text-accent">Community join requests</p>
        <h3 className="display mt-1 text-xl">Seconds-fast approval queue</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Verify the role before Approve. Player and Parent link owner access on the athlete
          profile. Already-approved rows can be fixed with Edit Role / Link — never overwrites
          existing admin or coach rights.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {["pending", "approved", "denied", "all"].map((key) => {
          const count =
            key === "all"
              ? requests.length
              : requests.filter((r) => (r.status || "pending") === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={cn(
                "border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                filter === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground/70 hover:border-accent"
              )}
            >
              {key} ({count})
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {visible.length ? (
          visible.map((request) => {
            const isPending = (request.status || "pending") === "pending";
            const isApproved = request.status === "approved";
            const hints = findDuplicatePlayers(
              {
                first_name: String(request.follow_label || request.players || "").split(" ")[0],
                last_name: String(request.follow_label || request.players || "")
                  .split(" ")
                  .slice(1)
                  .join(" "),
              },
              players
            ).slice(0, 3);

            return (
              <article key={request.id} className="border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold leading-tight">{request.name}</h4>
                      <span
                        className={cn(
                          "border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em]",
                          STATUS_STYLE[request.status] || STATUS_STYLE.pending
                        )}
                      >
                        {request.status || "pending"}
                      </span>
                    </div>
                    <p className="mt-1 break-all text-xs text-muted-foreground">{request.email}</p>
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    Requested {fmtWhen(request.created_date)}
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="eyebrow text-muted-foreground/70">Requested role</p>
                    <p className="mt-1 text-xs font-medium">
                      {COMMUNITY_LABELS[request.community_role] ||
                        ACCESS_LABELS[request.requested_level] ||
                        request.community_role ||
                        "—"}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow text-muted-foreground/70">Following</p>
                    <p className="mt-1 text-xs font-medium">
                      {request.follow_label || request.players || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow text-muted-foreground/70">Relationship</p>
                    <p className="mt-1 text-xs font-medium">
                      {RELATIONSHIP_LABELS[request.relationship] || request.relationship || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="eyebrow text-muted-foreground/70">Phone</p>
                    <p className="mt-1 text-xs font-medium">{request.phone || "—"}</p>
                  </div>
                </div>

                {request.message ? (
                  <p className="mt-3 border-l-2 border-accent/50 bg-secondary/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                    {request.message}
                  </p>
                ) : null}

                {hints.length ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <Search className="h-3.5 w-3.5 text-accent" />
                    <span className="font-semibold text-foreground">Player match hints:</span>
                    {hints.map((p) => (
                      <span key={p.id} className="border border-border px-2 py-0.5 text-muted-foreground">
                        {p.name}
                        {p.graduation_year ? ` · ${p.graduation_year}` : ""}
                      </span>
                    ))}
                  </div>
                ) : null}

                {isPending ? (
                  <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-end sm:justify-between">
                    {roleSelect(request)}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => approve(request)}
                        className="inline-flex items-center gap-1.5 bg-primary px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground disabled:opacity-60"
                      >
                        {busyId === request.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => deny(request)}
                        className="inline-flex items-center gap-1.5 border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/70 hover:border-destructive hover:text-destructive disabled:opacity-60"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        Deny
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMessaging(request);
                          setMessageBody(
                            `Hi ${String(request.name || "").split(" ")[0] || "there"},\n\nThanks for requesting to join BWBall.club. `
                          );
                        }}
                        className="inline-flex items-center gap-1.5 border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] hover:border-accent"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Message User
                      </button>
                    </div>
                  </div>
                ) : null}

                {isApproved ? (
                  <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-end sm:justify-between">
                    {roleSelect(request)}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => updateAccess(request)}
                        className="inline-flex items-center gap-1.5 border border-accent/50 bg-accent/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground hover:border-accent disabled:opacity-60"
                      >
                        {busyId === request.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Pencil className="h-3.5 w-3.5" />
                        )}
                        Edit Role / Link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMessaging(request);
                          setMessageBody(
                            `Hi ${String(request.name || "").split(" ")[0] || "there"},\n\n`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] hover:border-accent"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Message User
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        ) : (
          <div className="border border-border bg-card px-4 py-12 text-center text-xs text-muted-foreground">
            No join requests in this view.
          </div>
        )}
      </div>

      {messaging ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md border border-border bg-card p-5 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-accent">Message user</p>
                <h4 className="display mt-1 text-xl">{messaging.name}</h4>
                <p className="mt-0.5 break-all text-xs text-muted-foreground">{messaging.email}</p>
              </div>
              <button type="button" onClick={() => setMessaging(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className={`${LABEL} mt-4`} htmlFor="join-msg">
              Branded email body
            </label>
            <textarea
              id="join-msg"
              rows={7}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              className={INPUT}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setMessaging(null)} className={BTN.ghost}>
                Cancel
              </button>
              <button type="button" disabled={sendingMsg} onClick={sendMessage} className={BTN.accent}>
                {sendingMsg ? (
                  <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Mail className="mr-1 inline h-3.5 w-3.5" />
                )}
                Send email
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
