import { useState } from "react";
import { Loader2, UserCog, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useSiteData";
import { useToast } from "@/components/ui/use-toast";
import { BTN, CARD, INPUT, LABEL } from "@/lib/styles";

const ROLES = [
  { value: "head_coach", label: "Head coach", level: "coach" },
  { value: "assistant_coach", label: "Assistant coach", level: "coach" },
  { value: "team_admin", label: "Team admin", level: "team_admin" },
];

const splitNames = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// Coaches, assistants and team admins assigned from one place, without a
// request and without editing three records by hand: the member level, the
// team link and the team's own staff line all move together.
export default function CoachRolesPanel() {
  const { items: teams, reload } = useCollection("Team", "sort_order");
  const { toast } = useToast();
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState("");

  const draftFor = (id) => drafts[id] || { email: "", role: "head_coach" };
  const setDraft = (id, patch) =>
    setDrafts((current) => ({ ...current, [id]: { ...draftFor(id), ...patch } }));

  const findMember = async (email) => {
    const rows = await base44.entities.User.filter({ email });
    return rows[0] || null;
  };

  const unlink = async (member, team) => {
    if (!member) return;
    const linked = Array.isArray(member.linked_teams) ? member.linked_teams : [];
    await base44.entities.User.update(member.id, {
      linked_teams: linked.filter((id) => id !== team.id),
    });
  };

  const assign = async (team) => {
    const draft = draftFor(team.id);
    const email = draft.email.trim().toLowerCase();
    if (!email) {
      toast({ title: "Add the member's email first" });
      return;
    }
    setBusy(team.id);
    try {
      const member = await findMember(email);
      if (!member) {
        toast({
          title: "No member with that email",
          description: "Invite them from Users & roles, then assign the role.",
          variant: "destructive",
        });
        return;
      }
      const role = ROLES.find((item) => item.value === draft.role) || ROLES[0];
      const linked = Array.isArray(member.linked_teams) ? member.linked_teams : [];
      await base44.entities.User.update(member.id, {
        access_level: role.level,
        access_status: "approved",
        linked_teams: Array.from(new Set([...linked, team.id])),
      });

      const name = member.full_name || email;
      if (role.value === "head_coach") {
        await base44.entities.Team.update(team.id, { head_coach: name, head_coach_email: email });
      } else if (role.value === "assistant_coach") {
        await base44.entities.Team.update(team.id, {
          assistant_coaches: Array.from(new Set([...splitNames(team.assistant_coaches), name])).join(", "),
        });
      }
      setDraft(team.id, { email: "" });
      reload?.();
      toast({ title: "Role assigned", description: `${name} now has team access as ${role.label.toLowerCase()}.` });
    } catch {
      toast({ title: "Could not assign the role", variant: "destructive" });
    } finally {
      setBusy("");
    }
  };

  const removeHeadCoach = async (team) => {
    setBusy(team.id);
    try {
      const member = team.head_coach_email ? await findMember(team.head_coach_email) : null;
      await unlink(member, team);
      await base44.entities.Team.update(team.id, { head_coach: "", head_coach_email: "" });
      reload?.();
      toast({ title: "Head coach removed" });
    } catch {
      toast({ title: "Could not remove the coach", variant: "destructive" });
    } finally {
      setBusy("");
    }
  };

  const removeAssistant = async (team, name) => {
    await base44.entities.Team.update(team.id, {
      assistant_coaches: splitNames(team.assistant_coaches)
        .filter((item) => item !== name)
        .join(", "),
    });
    reload?.();
  };

  return (
    <div className="space-y-5">
      <div className="border border-accent/40 bg-accent/5 p-5">
        <p className="eyebrow text-accent">Coaching staff</p>
        <h3 className="display mt-1 text-2xl leading-none">Assign a coach in one step</h3>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Assigning a role grants that member the coaching level and links them to the team, so the
          team command room opens for them on their next visit. No request, no approval queue.
        </p>
      </div>

      {teams.map((team) => {
        const draft = draftFor(team.id);
        const assistants = splitNames(team.assistant_coaches);
        const teamName = [team.age_group, team.name].filter(Boolean).join(" ");
        return (
          <div key={team.id} className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
              <h4 className="display text-lg leading-none">{teamName}</h4>
              <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {[team.season, team.division].filter(Boolean).join(" · ") || "Team"}
              </span>
            </div>

            <div className="space-y-4 p-4">
              <div>
                <p className={LABEL}>Head coach</p>
                {team.head_coach ? (
                  <div className="flex items-center justify-between gap-2 border border-border px-3 py-2">
                    <span className="min-w-0 truncate text-sm">
                      <span className="font-medium">{team.head_coach}</span>
                      {team.head_coach_email ? (
                        <span className="ml-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                          {team.head_coach_email}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeHeadCoach(team)}
                      disabled={busy === team.id}
                      aria-label="Remove head coach"
                      className="shrink-0 p-1 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                    No head coach assigned.
                  </p>
                )}
              </div>

              {assistants.length ? (
                <div>
                  <p className={LABEL}>Assistant coaches</p>
                  <div className="flex flex-wrap gap-1.5">
                    {assistants.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1 border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]"
                      >
                        {name}
                        <button
                          type="button"
                          onClick={() => removeAssistant(team, name)}
                          aria-label={`Remove ${name}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-end">
                <label className="block">
                  <span className={LABEL}>Member email</span>
                  <input
                    value={draft.email}
                    onChange={(event) => setDraft(team.id, { email: event.target.value })}
                    placeholder="coach@email.com"
                    className={INPUT}
                    type="email"
                  />
                </label>
                <label className="block">
                  <span className={LABEL}>Role</span>
                  <select
                    value={draft.role}
                    onChange={(event) => setDraft(team.id, { role: event.target.value })}
                    className={INPUT}
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => assign(team)}
                  disabled={busy === team.id}
                  className={BTN.primary}
                >
                  {busy === team.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UserCog className="h-3.5 w-3.5" />
                  )}
                  Assign
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}