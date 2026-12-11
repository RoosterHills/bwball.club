import { LABEL } from "@/lib/styles";
import { ROLE_OPTIONS, deriveCapabilities } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Reusable "Select all that apply" Multi-Role + Multi-Team checkbox picker.
// Auto-derives capabilities for Owner / Admin / Coach and reveals optional
// capability toggles for Volunteers.
export default function RoleTeamPicker({
  roles = [],
  teamIds = [],
  teams = [],
  capabilities = {},
  onChange,
}) {
  const roleSet = new Set(roles);
  const teamSet = new Set(teamIds);
  const derived = deriveCapabilities(roles, capabilities);

  const toggleRole = (key) => {
    const next = new Set(roleSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    const nextRoles = [...next];
    const nextCaps = deriveCapabilities(nextRoles, capabilities);
    const nextTeams =
      nextCaps.isOrgPower && !teamSet.has("program")
        ? ["program", ...teamIds]
        : teamIds;
    onChange({
      roles: nextRoles,
      team_ids: nextTeams,
      can_create_events: nextCaps.can_create_events,
      can_generate_meet: nextCaps.can_generate_meet,
      can_send_emails: nextCaps.can_send_emails,
    });
  };

  const toggleTeam = (id) => {
    const next = new Set(teamSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({
      roles,
      team_ids: [...next],
      can_create_events: derived.can_create_events,
      can_generate_meet: derived.can_generate_meet,
      can_send_emails: derived.can_send_emails,
    });
  };

  const toggleCap = (flag) => {
    onChange({
      roles,
      team_ids: teamIds,
      can_create_events: flag === "can_create_events" ? !derived.can_create_events : derived.can_create_events,
      can_generate_meet: flag === "can_generate_meet" ? !derived.can_generate_meet : derived.can_generate_meet,
      can_send_emails: flag === "can_send_emails" ? !derived.can_send_emails : derived.can_send_emails,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className={LABEL}>Roles (Select all that apply)</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ROLE_OPTIONS.map((opt) => {
            const checked = roleSet.has(opt.key);
            return (
              <label
                key={opt.key}
                className={cn(
                  "flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-xs font-medium transition-colors",
                  checked ? "border-accent bg-accent/10 text-foreground" : "border-border text-muted-foreground hover:border-accent/60"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleRole(opt.key)}
                  className="accent-accent"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <p className={LABEL}>Teams (Select all that apply)</p>
        <div className="mt-1.5 grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
          <label
            className={cn(
              "flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-xs font-semibold transition-colors",
              teamSet.has("program")
                ? "border-accent bg-accent/10 text-foreground"
                : "border-border text-muted-foreground hover:border-accent/60"
            )}
          >
            <input
              type="checkbox"
              checked={teamSet.has("program")}
              onChange={() => toggleTeam("program")}
              className="accent-accent"
            />
            <span>Entire Program (All Teams)</span>
          </label>
          {teams.map((team) => {
            const checked = teamSet.has(team.id);
            const label = [team.age_group, team.name].filter(Boolean).join(" · ") || team.name;
            return (
              <label
                key={team.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2 border px-2.5 py-2 text-xs font-medium transition-colors",
                  checked
                    ? "border-accent bg-accent/10 text-foreground"
                    : "border-border text-muted-foreground hover:border-accent/60"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleTeam(team.id)}
                  className="accent-accent"
                />
                <span className="truncate">{label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="border border-border bg-secondary/30 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={LABEL}>Calendar &amp; Email Capabilities</p>
          {derived.autoDerived ? (
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-accent">
              Auto-enabled by {derived.isOrgPower ? "Owner / Admin" : "Coach"}
            </span>
          ) : null}
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {[
            ["can_create_events", "Create Events"],
            ["can_generate_meet", "Generate Meet"],
            ["can_send_emails", "Send Emails"],
          ].map(([flag, text]) => (
            <label
              key={flag}
              className={cn(
                "flex items-center gap-2 text-xs",
                derived.autoDerived || !roleSet.has("volunteer") ? "opacity-75" : "cursor-pointer"
              )}
            >
              <input
                type="checkbox"
                checked={derived[flag]}
                disabled={derived.autoDerived || !roleSet.has("volunteer")}
                onChange={() => toggleCap(flag)}
                className="accent-accent"
              />
              <span>{text}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
