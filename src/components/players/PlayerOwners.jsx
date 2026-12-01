import { useState } from "react";
import { Check, ShieldCheck, UserPlus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { ownerEmails } from "@/lib/playerFields";
import { BTN, CARD, INPUT, LABEL } from "@/lib/styles";

const RELATIONSHIPS = [
  { value: "self", label: "I'm the player" },
  { value: "parent", label: "Parent" },
  { value: "guardian", label: "Guardian" },
  { value: "family", label: "Family member" },
  { value: "coach", label: "Coach" },
];

const nextOwnerEmails = (player, email) => {
  const list = ownerEmails(player);
  const value = String(email || "").toLowerCase();
  return list.includes(value) ? list.join(",") : [...list, value].join(",");
};

export default function PlayerOwners({ player, ownerships = [], isAdmin, onChanged }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [relationship, setRelationship] = useState("parent");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [assignEmail, setAssignEmail] = useState("");
  const [assignRelation, setAssignRelation] = useState("parent");

  const email = String(user?.email || "").toLowerCase();
  const approvedRows = ownerships.filter((row) => row.status === "approved");
  const approvedEmails = ownerEmails(player);
  // owner_emails is the authority: an approved owner is visible to everyone
  // even though each member can only read their own request rows.
  const approved = approvedEmails.length
    ? approvedEmails.map((ownerEmail) => {
        const row = approvedRows.find(
          (item) => String(item.owner_email || "").toLowerCase() === ownerEmail
        );
        return row || { id: ownerEmail, owner_email: ownerEmail, owner_name: ownerEmail };
      })
    : approvedRows;
  const pending = ownerships.filter((row) => row.status === "pending");
  const mine = ownerships.find((row) => String(row.owner_email || "").toLowerCase() === email);

  const request = async () => {
    setBusy(true);
    try {
      await base44.entities.PlayerOwnership.create({
        player: player.id,
        player_name: player.name,
        owner_name: user?.full_name || user?.email || "",
        owner_email: user?.email || "",
        relationship,
        message,
      });
      toast({
        title: "Ownership requested",
        description: "The club reviews every request before profile editing opens.",
      });
      setMessage("");
      onChanged?.();
    } catch {
      toast({ title: "Could not send the request", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const review = async (row, status) => {
    setBusy(true);
    try {
      await base44.entities.PlayerOwnership.update(row.id, { status });
      if (status === "approved") {
        await base44.entities.Player.update(player.id, {
          owner_emails: nextOwnerEmails(player, row.owner_email),
        });
      }
      toast({ title: status === "approved" ? "Owner approved" : "Request denied" });
      onChanged?.();
    } catch {
      toast({ title: "Could not update the request", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  // Admins assign ownership outright: no request, no waiting for the family to
  // find the form.
  const assign = async () => {
    const value = assignEmail.trim().toLowerCase();
    if (!value) return;
    setBusy(true);
    try {
      const rows = await base44.entities.User.filter({ email: value });
      const member = rows[0];
      await base44.entities.PlayerOwnership.create({
        player: player.id,
        player_name: player.name,
        owner_name: member?.full_name || value,
        owner_email: value,
        relationship: assignRelation,
        status: "approved",
      });
      await base44.entities.Player.update(player.id, {
        owner_emails: nextOwnerEmails(player, value),
      });
      setAssignEmail("");
      toast({
        title: "Owner assigned",
        description: `${member?.full_name || value} can manage this profile now.`,
      });
      onChanged?.();
    } catch {
      toast({ title: "Could not assign the owner", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const removeOwner = async (ownerEmail) => {
    const value = String(ownerEmail || "").toLowerCase();
    setBusy(true);
    try {
      await base44.entities.Player.update(player.id, {
        owner_emails: ownerEmails(player)
          .filter((item) => item !== value)
          .join(","),
      });
      const rows = approvedRows.filter(
        (row) => String(row.owner_email || "").toLowerCase() === value
      );
      await Promise.all(
        rows.map((row) => base44.entities.PlayerOwnership.update(row.id, { status: "denied" }))
      );
      toast({ title: "Ownership removed" });
      onChanged?.();
    } catch {
      toast({ title: "Could not remove the owner", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={CARD}>
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
        <h3 className="eyebrow text-muted-foreground">Profile ownership</h3>
        <span className="eyebrow text-muted-foreground/60">
          {approved.length ? "Managed by the family" : "Unclaimed"}
        </span>
      </div>

      <div className="space-y-4 p-4">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Following is open to everyone. Ownership is different: a player and their family can each
          be approved to manage photos, biography, recruiting details and cards. Statistics always
          stay system generated.
        </p>

        {approved.length ? (
          <ul className="space-y-1.5">
            {approved.map((row) => (
              <li key={row.id} className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="font-medium">{row.owner_name || row.owner_email}</span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {row.relationship}
                </span>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => removeOwner(row.owner_email)}
                    disabled={busy}
                    aria-label="Remove ownership"
                    className="ml-auto p-1 text-muted-foreground hover:text-destructive disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No approved owners yet.</p>
        )}

        {isAdmin && pending.length ? (
          <div className="border border-accent/40 bg-accent/[0.06] p-3">
            <p className="eyebrow text-accent">Requests to review</p>
            <ul className="mt-2 space-y-2">
              {pending.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-medium">{row.owner_name || row.owner_email}</span>
                    <span className="block truncate text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {row.relationship} · {row.owner_email}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => review(row, "approved")}
                    disabled={busy}
                    className="inline-flex items-center gap-1 border border-accent bg-accent px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-foreground disabled:opacity-60"
                  >
                    <Check className="h-3 w-3" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => review(row, "denied")}
                    disabled={busy}
                    className="inline-flex items-center gap-1 border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground hover:text-destructive disabled:opacity-60"
                  >
                    <X className="h-3 w-3" /> Deny
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {isAdmin ? (
          <div className="border-t border-border/70 pt-3">
            <p className={LABEL}>Assign an owner</p>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
              <input
                value={assignEmail}
                onChange={(event) => setAssignEmail(event.target.value)}
                placeholder="parent@email.com"
                type="email"
                className={INPUT}
              />
              <select
                value={assignRelation}
                onChange={(event) => setAssignRelation(event.target.value)}
                className={INPUT}
                aria-label="Relationship"
              >
                {RELATIONSHIPS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={assign} disabled={busy} className={BTN.ghost}>
                <UserPlus className="h-3.5 w-3.5" /> Assign
              </button>
            </div>
          </div>
        ) : null}

        {!isAdmin && mine?.status === "approved" ? (
          <p className="border border-accent/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
            You manage this profile
          </p>
        ) : !isAdmin && mine?.status === "pending" ? (
          <p className="border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Ownership request pending review
          </p>
        ) : !isAdmin ? (
          <div className="space-y-2 border-t border-border/70 pt-3">
            <p className="eyebrow text-muted-foreground">
              {mine?.status === "denied" ? "Request again" : "Request ownership"}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className={LABEL}>Connection</span>
                <select
                  value={relationship}
                  onChange={(event) => setRelationship(event.target.value)}
                  className={INPUT}
                >
                  {RELATIONSHIPS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={LABEL}>Note for the club</span>
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Team, season, anything helpful"
                  className={INPUT}
                />
              </label>
            </div>
            <button type="button" onClick={request} disabled={busy} className={BTN.small}>
              <UserPlus className="mr-1.5 h-3 w-3" /> Send request
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}