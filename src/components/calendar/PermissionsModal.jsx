import { useEffect, useState } from "react";
import { Loader2, Plus, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { ROLE_LABELS, legacyLevelForRoles, normalizeRoles, normalizeTeamIds } from "@/lib/permissions";
import RoleTeamPicker from "@/components/permissions/RoleTeamPicker";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export default function PermissionsModal({ open, onOpenChange, teams = [] }) {
  const { toast } = useToast();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [email, setEmail] = useState("");
  const [draft, setDraft] = useState({
    roles: ["coach"],
    team_ids: [],
    can_create_events: true,
    can_generate_meet: true,
    can_send_emails: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.UserPermission.filter({ tenant_slug: "bwball" });
      setList(rows(res));
    } catch {
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const startNew = () => {
    setEditingId("new");
    setEmail("");
    setDraft({
      roles: ["coach"],
      team_ids: [],
      can_create_events: true,
      can_generate_meet: true,
      can_send_emails: true,
    });
  };

  const startEdit = (perm) => {
    setEditingId(perm.id);
    setEmail(perm.user_email || "");
    setDraft({
      roles: normalizeRoles(perm),
      team_ids: normalizeTeamIds(perm),
      can_create_events: Boolean(perm.can_create_events),
      can_generate_meet: Boolean(perm.can_generate_meet),
      can_send_emails: Boolean(perm.can_send_emails),
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      toast({ title: "Enter a user email", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tenant_slug: "bwball",
        user_email: cleanEmail,
        roles: draft.roles,
        team_ids: draft.team_ids,
        base_role: legacyLevelForRoles(draft.roles),
        scope: draft.team_ids.includes("program") ? "program" : draft.team_ids[0] || "program",
        can_create_events: Boolean(draft.can_create_events),
        can_generate_meet: Boolean(draft.can_generate_meet),
        can_send_emails: Boolean(draft.can_send_emails),
      };

      if (editingId && editingId !== "new") {
        await base44.entities.UserPermission.update(editingId, payload);
      } else {
        const existing = list.find((p) => String(p.user_email || "").toLowerCase() === cleanEmail);
        if (existing) await base44.entities.UserPermission.update(existing.id, payload);
        else await base44.entities.UserPermission.create(payload);
      }

      toast({ title: "Permissions saved", description: cleanEmail });
      setEditingId(null);
      await load();
    } catch {
      toast({ title: "Could not save permissions", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const teamName = (id) => {
    if (id === "program") return "Entire Program";
    const t = teams.find((item) => item.id === id);
    return t ? [t.age_group, t.name].filter(Boolean).join(" ") : id;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-2xl">
            <ShieldCheck className="h-5 w-5 text-accent" />
            Calendar &amp; Team Permissions
          </DialogTitle>
          <DialogDescription>
            Assign multiple roles and multiple teams to coaches, parents, admins, and volunteers.
          </DialogDescription>
        </DialogHeader>

        {editingId ? (
          <form onSubmit={save} className="mt-2 space-y-4">
            <div>
              <label htmlFor="perm-email" className={LABEL}>User Email</label>
              <input
                id="perm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coach@example.com"
                className={INPUT}
              />
            </div>

            <RoleTeamPicker
              roles={draft.roles}
              teamIds={draft.team_ids}
              teams={teams}
              capabilities={draft}
              onChange={setDraft}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingId(null)} className={BTN.ghost}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={BTN.accent}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Save Permissions
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-2 space-y-3">
            <div className="flex justify-end">
              <button type="button" onClick={startNew} className={BTN.accent}>
                <Plus className="h-3.5 w-3.5" /> Add / Update Person
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
              </div>
            ) : list.length ? (
              <div className="divide-y divide-border border border-border">
                {list.map((perm) => {
                  const pRoles = normalizeRoles(perm);
                  const pTeams = normalizeTeamIds(perm);
                  return (
                    <div key={perm.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{perm.user_email}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <strong>Roles:</strong>{" "}
                          {pRoles.length ? pRoles.map((r) => ROLE_LABELS[r] || r).join(", ") : "None"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <strong>Teams:</strong>{" "}
                          {pTeams.length ? pTeams.map(teamName).join(", ") : "None"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(perm)}
                        className={BTN.ghost}
                      >
                        Edit Roles &amp; Teams
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="border border-border p-6 text-center text-sm text-muted-foreground">
                No custom permissions yet. Click &ldquo;Add / Update Person&rdquo; above or use Subscribe → Sync Tenants &amp; Feeds to seed owner permissions.
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
