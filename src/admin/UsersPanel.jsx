import { useEffect, useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useCollection } from "@/hooks/useSiteData";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN } from "@/lib/styles";
import { logAudit } from "@/lib/audit";
import {
  ROLE_LABELS,
  deriveCapabilities,
  legacyLevelForRoles,
  normalizeRoles,
  normalizeTeamIds,
} from "@/lib/permissions";
import RoleTeamPicker from "@/components/permissions/RoleTeamPicker";

const STATUSES = ["pending", "approved", "denied"];
const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const selectClass = "w-full border border-input bg-background px-2 py-1 text-xs outline-none focus:border-accent";

function StatusSelect({ user, onChange }) {
  return (
    <select
      value={user.access_status || "pending"}
      onChange={(e) => onChange(user, { access_status: e.target.value })}
      className={selectClass}
    >
      {STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

export default function UsersPanel() {
  const { toast } = useToast();
  const { items: teams } = useCollection("Team", "sort_order");
  const [users, setUsers] = useState([]);
  const [permsByEmail, setPermsByEmail] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [busy, setBusy] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [draft, setDraft] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [userRes, permRes] = await Promise.all([
        base44.entities.User.list(),
        base44.entities.UserPermission.filter({ tenant_slug: "bwball" }).catch(() => []),
      ]);
      setUsers(rows(userRes));
      const map = {};
      rows(permRes).forEach((p) => {
        if (p.user_email) map[String(p.user_email).toLowerCase()] = p;
      });
      setPermsByEmail(map);
      setError("");
    } catch {
      setError("Sign in as an administrator to manage users and roles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeAccess = async (user, patch) => {
    try {
      await base44.entities.User.update(user.id, patch);
      logAudit({
        action: "Access updated",
        entity: "User",
        label: `${user.email} → ${Object.values(patch).join(", ")}`,
      });
      toast({ title: "Access updated" });
      await load();
    } catch {
      setError("Could not change access. You may need to be signed in as an admin.");
    }
  };

  const openEditor = (user) => {
    const perm = permsByEmail[String(user.email || "").toLowerCase()] || {};
    const mergedRoles = [...new Set([...normalizeRoles(user), ...normalizeRoles(perm)])];
    const mergedTeams = [...new Set([...normalizeTeamIds(user), ...normalizeTeamIds(perm)])];
    const caps = deriveCapabilities(mergedRoles, perm);
    setEditingUser(user);
    setDraft({
      roles: mergedRoles,
      team_ids: mergedTeams,
      can_create_events: caps.can_create_events,
      can_generate_meet: caps.can_generate_meet,
      can_send_emails: caps.can_send_emails,
    });
  };

  const saveEditor = async () => {
    if (!editingUser || !draft) return;
    setSavingDraft(true);
    try {
      const cleanEmail = String(editingUser.email || "").toLowerCase();
      const isOrgAdmin = draft.roles.includes("owner") || draft.roles.includes("admin");
      const linkedTeams = draft.team_ids.filter((id) => id !== "program");
      const legacyLevel = legacyLevelForRoles(draft.roles);

      await base44.entities.User.update(editingUser.id, {
        role: isOrgAdmin ? "admin" : "user",
        access_level: legacyLevel,
        roles: draft.roles,
        linked_teams: linkedTeams,
      });

      const permPayload = {
        tenant_slug: "bwball",
        user_email: cleanEmail,
        roles: draft.roles,
        team_ids: draft.team_ids,
        base_role: legacyLevel,
        scope: draft.team_ids.includes("program") ? "program" : linkedTeams[0] || "program",
        can_create_events: Boolean(draft.can_create_events),
        can_generate_meet: Boolean(draft.can_generate_meet),
        can_send_emails: Boolean(draft.can_send_emails),
      };

      const existing = permsByEmail[cleanEmail];
      if (existing?.id) {
        await base44.entities.UserPermission.update(existing.id, permPayload);
      } else {
        await base44.entities.UserPermission.create(permPayload);
      }

      logAudit({
        action: "Roles & Teams updated",
        entity: "User",
        label: `${cleanEmail} → [${draft.roles.join(", ")}]`,
      });
      toast({ title: "Roles & teams saved", description: cleanEmail });
      setEditingUser(null);
      setDraft(null);
      await load();
    } catch {
      toast({ title: "Could not save roles & teams", variant: "destructive" });
    } finally {
      setSavingDraft(false);
    }
  };

  const invite = async (event) => {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;
    setBusy(true);
    setError("");
    try {
      await base44.users.inviteUser(address, role);
      logAudit({ action: "Invited", entity: "User", label: `${address} as ${role}` });
      toast({ title: "Invitation sent", description: address });
      setEmail("");
    } catch {
      setError("Could not send that invitation. You may need to be signed in as an admin.");
    } finally {
      setBusy(false);
    }
  };

  const teamLabel = (id) => {
    if (id === "program") return "Entire Program";
    const team = teams.find((t) => t.id === id);
    return team ? [team.age_group, team.name].filter(Boolean).join(" ") : id;
  };

  return (
    <div className="space-y-5">
      <div className="border border-border bg-card p-5">
        <p className="eyebrow text-accent">Add someone</p>
        <h3 className="display mt-2 text-xl">Invite a coach, board member, or helper</h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Admins can manage everything in this dashboard. After they join, assign multiple roles and teams below.
        </p>
        <form onSubmit={invite} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="coach@example.com"
            className="w-full flex-1 border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="border border-input bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send invite"}
          </button>
        </form>
      </div>

      {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}

      {loading ? (
        <div className="flex items-center justify-center border border-border bg-card py-16">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
        </div>
      ) : users.length ? (
        <div className="divide-y divide-border border border-border bg-card">
          {users.map((user) => {
            const perm = permsByEmail[String(user.email || "").toLowerCase()] || {};
            const uRoles = [...new Set([...normalizeRoles(user), ...normalizeRoles(perm)])];
            const uTeams = [...new Set([...normalizeTeamIds(user), ...normalizeTeamIds(perm)])];

            return (
              <div key={user.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{user.full_name || "—"}</p>
                  <p className="break-all text-xs text-muted-foreground">{user.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {uRoles.length ? (
                      uRoles.map((r) => (
                        <span
                          key={r}
                          className="border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-accent"
                        >
                          {ROLE_LABELS[r] || r}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-muted-foreground">No roles assigned</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    <strong>Teams:</strong>{" "}
                    {uTeams.length ? uTeams.map(teamLabel).join(", ") : "None"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-28">
                    <StatusSelect user={user} onChange={changeAccess} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditor(user)}
                    className={BTN.ghost}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Roles &amp; Teams
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-border bg-card">
          <p className="px-4 py-12 text-center text-sm text-muted-foreground">
            No one has joined yet. Send the first invitation above.
          </p>
        </div>
      )}

      <Dialog open={Boolean(editingUser)} onOpenChange={(o) => !o && setEditingUser(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Edit Roles &amp; Teams
            </DialogTitle>
            <DialogDescription>
              {editingUser?.full_name || editingUser?.email} ({editingUser?.email})
            </DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="mt-2 space-y-4">
              <RoleTeamPicker
                roles={draft.roles}
                teamIds={draft.team_ids}
                teams={teams}
                capabilities={draft}
                onChange={setDraft}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingUser(null)} className={BTN.ghost}>
                  Cancel
                </button>
                <button type="button" onClick={saveEditor} disabled={savingDraft} className={BTN.accent}>
                  {savingDraft ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Save Roles &amp; Teams
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
