import { useEffect, useMemo, useState } from "react";
import { Ban, Check, Copy, Loader2, Mail, MessageSquare, RefreshCw, Send } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { INVITE_ROLES, ROLE_LABEL_MAP, SPORT_OPTIONS } from "@/lib/onboarding";
import TeamGroupLinkCopy from "@/components/onboarding/TeamGroupLinkCopy";

const STATUS_STYLE = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  accepted: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
  expired: "border-border bg-secondary text-muted-foreground",
  revoked: "border-red-500/40 bg-red-500/10 text-red-700",
};

const CLAIM_RELATIONSHIPS = [
  { key: "parent", label: "Parent / Guardian" },
  { key: "self", label: "Player (self)" },
  { key: "guardian", label: "Guardian" },
  { key: "family", label: "Family member" },
  { key: "coach", label: "Coach" },
  { key: "staff", label: "Staff" },
];

function buildSmsForRow(inv) {
  const origin = window.location.origin;
  const isClaim = String(inv.invite_kind || "program") === "claim";
  const joinUrl = isClaim
    ? `${origin}/join?claim=${encodeURIComponent(inv.token || "")}`
    : `${origin}/join?token=${encodeURIComponent(inv.token || "")}`;
  const first = String(inv.invitee_name || "there").trim().split(/\s+/)[0];
  const notePart = inv.personal_note ? ` ${inv.personal_note.trim()}` : "";
  if (isClaim) {
    return `Hi ${first}! Welcome to BWBall.club. Your player profile has been created. Claim your free account here: ${joinUrl}${notePart}`;
  }
  return `Hi ${first}! You're invited to join BWBall.club (Big Walnut Baseball & Basketball) — 100% free, no cost to participate. Get schedules, photos, stats, trading cards & program history.${notePart} Create your free account here: ${joinUrl}`;
}

const normalizeSports = (sports) => {
  if (!Array.isArray(sports) || !sports.length) return ["baseball"];
  return [...new Set(sports.map((s) => String(s || "").toLowerCase()).filter(Boolean))];
};

export default function SendInviteTab({
  invitations = [],
  players = [],
  onReload,
  defaultSports = null,
  teamLabel = "",
  compact = false,
}) {
  const { toast } = useToast();
  const initialSports = normalizeSports(defaultSports);
  const [inviteKind, setInviteKind] = useState("program");
  const [playerQuery, setPlayerQuery] = useState("");
  const [form, setForm] = useState({
    invitee_name: "",
    invitee_email: "",
    invitee_phone: "",
    invited_roles: ["player", "parent"],
    suggested_sports: initialSports,
    personal_note: "",
    sent_via: "both",
    player_id: "",
    claim_relationship: "parent",
  });
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [lastResult, setLastResult] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  const playerMatches = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return players.slice(0, 8);
    return players
      .filter((p) => String(p.name || "").toLowerCase().includes(q))
      .slice(0, 12);
  }, [players, playerQuery]);

  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === form.player_id) || null,
    [players, form.player_id]
  );

  const defaultSportsKey = Array.isArray(defaultSports) ? defaultSports.join(",") : "";
  useEffect(() => {
    if (!defaultSportsKey) return;
    setForm((cur) => ({ ...cur, suggested_sports: normalizeSports(defaultSportsKey.split(",")) }));
  }, [defaultSportsKey]);

  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));

  const toggleArr = (field, val) => {
    setForm((cur) => {
      const list = cur[field] || [];
      return {
        ...cur,
        [field]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val],
      };
    });
  };

  const copyText = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast({ title: `${label} copied to clipboard` });
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      toast({ title: "Could not copy", variant: "destructive" });
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault?.();
    if (!form.invitee_name.trim()) {
      toast({ title: "Invitee name is required", variant: "destructive" });
      return;
    }
    if (inviteKind === "claim" && !form.player_id) {
      toast({ title: "Select a player profile to claim", variant: "destructive" });
      return;
    }
    if ((form.sent_via === "email" || form.sent_via === "both") && !form.invitee_email.trim()) {
      toast({ title: "Email address is required when sending via email", variant: "destructive" });
      return;
    }

    setSending(true);
    try {
      const res = await base44.functions.invoke("sendProgramInvite", {
        ...form,
        invite_kind: inviteKind,
        origin: window.location.origin,
      });
      if (res.data?.error) {
        toast({ title: "Could not create invitation", description: res.data.error, variant: "destructive" });
        return;
      }
      setLastResult(res.data);
      if (res.data?.email_error) {
        toast({
          title: "Invitation created (Email warning)",
          description: res.data.email_error,
          variant: "destructive",
        });
      } else {
        toast({
          title: res.data?.email_sent
            ? inviteKind === "claim"
              ? "Claim invite emailed & SMS ready"
              : "Invitation emailed & SMS ready"
            : "Invitation link & SMS ready",
          description: form.invitee_name,
        });
      }
      setForm({
        invitee_name: "",
        invitee_email: "",
        invitee_phone: "",
        invited_roles: ["player", "parent"],
        suggested_sports: normalizeSports(defaultSports),
        personal_note: "",
        sent_via: "both",
        player_id: "",
        claim_relationship: "parent",
      });
      setPlayerQuery("");
      await onReload?.();
    } catch (err) {
      const detail = err?.response?.data?.error || err?.message || "Please try again.";
      toast({ title: "Could not send invitation", description: detail, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleResend = async (inv) => {
    setBusyId(inv.id);
    try {
      const res = await base44.functions.invoke("sendProgramInvite", {
        resend_id: inv.id,
        origin: window.location.origin,
      });
      if (res.data?.error) {
        toast({ title: "Resend failed", description: res.data.error, variant: "destructive" });
      } else {
        setLastResult(res.data);
        toast({ title: "Invitation resent", description: inv.invitee_name });
        await onReload?.();
      }
    } catch {
      toast({ title: "Could not resend invitation", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  const handleRevoke = async (inv) => {
    setBusyId(inv.id);
    try {
      await base44.entities.Invitation.update(inv.id, { status: "revoked" });
      toast({ title: "Invitation revoked", description: inv.invitee_name });
      await onReload?.();
    } catch {
      toast({ title: "Could not revoke invitation", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <TeamGroupLinkCopy />

      {/* Send Invitation Form */}
      <div className={cn("border border-border bg-card", compact ? "p-4" : "p-5")}>
        <p className="eyebrow text-accent">Program Invitation</p>
        <h3 className="display mt-1 text-xl">
          {teamLabel
            ? `Invite Player / Family · ${teamLabel}`
            : inviteKind === "claim"
              ? "Send a Claim Account invite"
              : "Invite an Athlete, Family, Coach, Staff, or Alumni"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {inviteKind === "claim"
            ? "Attaches a parent/player/staff email to an existing player profile and sends a Claim Account link + ready-to-copy SMS. They set a password and are auto-approved."
            : "Sends a mobile-friendly HTML email via BWBall Club and generates a ready-to-text SMS message with a personalized /join link. Always highlights 100% free participation."}
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label className={LABEL}>Invite type</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[
                { key: "program", label: "Program invite" },
                { key: "claim", label: "Claim Account" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setInviteKind(opt.key)}
                  className={cn(
                    "border px-3 py-1.5 text-xs font-semibold transition-colors",
                    inviteKind === opt.key
                      ? "border-accent bg-accent/15 text-foreground"
                      : "border-border bg-background text-muted-foreground"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {inviteKind === "claim" ? (
            <div className="space-y-3 border border-border bg-secondary/30 p-3">
              <div>
                <label htmlFor="claim-player-q" className={LABEL}>
                  Link to player profile *
                </label>
                <input
                  id="claim-player-q"
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                  placeholder="Search players by name…"
                  className={INPUT}
                />
                {selectedPlayer ? (
                  <p className="mt-2 text-xs font-medium text-foreground">
                    Selected: {selectedPlayer.name}
                    {selectedPlayer.graduation_year ? ` · Class of ${selectedPlayer.graduation_year}` : ""}
                  </p>
                ) : null}
                <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-auto">
                  {playerMatches.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        set({ player_id: p.id });
                        setPlayerQuery(p.name || "");
                      }}
                      className={cn(
                        "border px-2.5 py-1 text-[11px] transition-colors",
                        form.player_id === p.id
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-accent/50"
                      )}
                    >
                      {p.name}
                    </button>
                  ))}
                  {!playerMatches.length ? (
                    <p className="text-xs text-muted-foreground">No players match that search.</p>
                  ) : null}
                </div>
              </div>
              <div>
                <label className={LABEL}>Claim relationship</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {CLAIM_RELATIONSHIPS.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => set({ claim_relationship: r.key })}
                      className={cn(
                        "border px-2.5 py-1 text-xs font-medium transition-colors",
                        form.claim_relationship === r.key
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="inv-name" className={LABEL}>Invitee Name *</label>
              <input
                id="inv-name"
                value={form.invitee_name}
                onChange={(e) => set({ invitee_name: e.target.value })}
                placeholder="e.g. Sarah Miller"
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="inv-email" className={LABEL}>Email Address</label>
              <input
                id="inv-email"
                type="email"
                value={form.invitee_email}
                onChange={(e) => set({ invitee_email: e.target.value })}
                placeholder="family@example.com"
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="inv-phone" className={LABEL}>Mobile Phone (Optional)</label>
              <input
                id="inv-phone"
                type="tel"
                value={form.invitee_phone}
                onChange={(e) => set({ invitee_phone: e.target.value })}
                placeholder="(614) 555-0199"
                className={INPUT}
              />
            </div>
          </div>

          {inviteKind === "program" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL}>Invited Role(s)</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INVITE_ROLES.map((r) => {
                  const active = form.invited_roles.includes(r.key);
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        toggleArr("invited_roles", r.key);
                      }}
                      className={cn(
                        "border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={LABEL}>Suggested Sport(s)</label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SPORT_OPTIONS.map((sp) => {
                  const active = form.suggested_sports.includes(sp.key);
                  return (
                    <button
                      key={sp.key}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        toggleArr("suggested_sports", sp.key);
                      }}
                      className={cn(
                        "border px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="inv-via" className={LABEL}>Delivery Method</label>
              <select
                id="inv-via"
                value={form.sent_via}
                onChange={(e) => set({ sent_via: e.target.value })}
                className={INPUT}
              >
                <option value="both">Email + Copy SMS</option>
                <option value="email">Email Only</option>
                <option value="sms">SMS Copy Only (No Email)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="inv-note" className={LABEL}>Personal Note (Optional)</label>
              <input
                id="inv-note"
                value={form.personal_note}
                onChange={(e) => set({ personal_note: e.target.value })}
                placeholder="e.g. Great seeing you at practice! Here's our team hub."
                className={INPUT}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSend}
              disabled={sending}
              className={BTN.accent}
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {form.sent_via === "sms" ? "Generate Invite & SMS Text" : "Send Invitation"}
            </button>
          </div>
        </div>
      </div>

      {/* Latest Generated Link & SMS Snippet */}
      {lastResult ? (
        <div className="border border-accent/50 bg-accent/5 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
              Ready to Share &middot; {lastResult.invitation?.invitee_name}
            </p>
            {lastResult.email_sent ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <Mail className="h-3.5 w-3.5" /> HTML Email Sent
              </span>
            ) : null}
          </div>

          <div>
            <p className={LABEL}>Ready-to-Copy SMS Text Message</p>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-start">
              <textarea
                readOnly
                rows={3}
                value={lastResult.sms_text || ""}
                className={cn(INPUT, "flex-1 bg-background text-xs")}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  copyText(lastResult.sms_text || "", "last-sms", "SMS message");
                }}
                className={BTN.accent}
              >
                {copiedKey === "last-sms" ? <Check className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
                Copy SMS
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
            <span className="truncate font-mono text-[11px] text-muted-foreground">
              {lastResult.join_url}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                copyText(lastResult.join_url || "", "last-url", "Invite link");
              }}
              className={BTN.ghost}
            >
              {copiedKey === "last-url" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy Link
            </button>
          </div>
        </div>
      ) : null}

      {/* Active Invitations Tracker */}
      <div className="border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h4 className="display text-lg">Invitations Tracker ({invitations.length})</h4>
        </div>
        {invitations.length ? (
          <div className="divide-y divide-border">
            {invitations.map((inv) => {
              const isClaim = String(inv.invite_kind || "program") === "claim";
              const joinUrl = isClaim
                ? `${window.location.origin}/join?claim=${encodeURIComponent(inv.token || "")}`
                : `${window.location.origin}/join?token=${encodeURIComponent(inv.token || "")}`;
              const isBusy = busyId === inv.id;
              return (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{inv.invitee_name}</p>
                      {isClaim ? (
                        <span className="border border-accent/40 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-accent">
                          Claim
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em]",
                          STATUS_STYLE[inv.status] || STATUS_STYLE.pending
                        )}
                      >
                        {inv.status || "pending"}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-muted-foreground">
                        via {inv.sent_via || "email"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[inv.invitee_email, inv.invitee_phone].filter(Boolean).join(" · ") || "Link / SMS only"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Roles:{" "}
                      {(inv.invited_roles || []).map((r) => ROLE_LABEL_MAP[r] || r).join(", ") || "—"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        copyText(joinUrl, `url-${inv.id}`, "Invite link");
                      }}
                      className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                    >
                      <Copy className="h-3 w-3" /> Link
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        copyText(buildSmsForRow(inv), `sms-${inv.id}`, "SMS text");
                      }}
                      className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                    >
                      <MessageSquare className="h-3 w-3" /> SMS
                    </button>
                    {inv.status !== "accepted" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          handleResend(inv);
                        }}
                        className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                      >
                        {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                        Resend
                      </button>
                    ) : null}
                    {inv.status === "pending" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          handleRevoke(inv);
                        }}
                        className="inline-flex items-center gap-1 border border-red-500/40 px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-red-700 hover:bg-red-500/10"
                      >
                        <Ban className="h-3 w-3" /> Revoke
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-xs text-muted-foreground">
            No invitations sent yet. Use the form above to invite your first family or coach.
          </p>
        )}
      </div>
    </div>
  );
}
