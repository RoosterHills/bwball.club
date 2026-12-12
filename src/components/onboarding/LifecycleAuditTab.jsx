import { useMemo, useState } from "react";
import { Archive, GraduationCap, Loader2, Plus, RotateCcw, Search, UserCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { appendProgramAudit } from "@/lib/onboarding";
import { deriveCapabilities, legacyLevelForRoles } from "@/lib/permissions";

const STATUS_STYLE = {
  active: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
  alumni: "border-purple-500/40 bg-purple-500/10 text-purple-700",
  archived: "border-border bg-secondary text-muted-foreground",
};

const formatDateTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "—" };
  return {
    date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
  };
};

export default function LifecycleAuditTab({ players = [], auditLogs = [], onReload }) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [playerQuery, setPlayerQuery] = useState("");
  const [auditQuery, setAuditQuery] = useState("");
  const [busyId, setBusyId] = useState("");

  // Manual Add modal state
  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState("player");
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    phone: "",
    graduation_year: "",
    current_school: "",
  });
  const [savingAdd, setSavingAdd] = useState(false);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    return players.filter((p) => {
      const st = String(p.status || "active").toLowerCase();
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.graduation_year || "").toLowerCase().includes(q) ||
        String(p.guardian_names || "").toLowerCase().includes(q)
      );
    });
  }, [players, statusFilter, playerQuery]);

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditLogs.filter((row) => {
      if (!q) return true;
      return (
        String(row.actor_name || row.actor_email || "").toLowerCase().includes(q) ||
        String(row.action || "").toLowerCase().includes(q) ||
        String(row.player_name || "").toLowerCase().includes(q) ||
        String(row.notes || "").toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditQuery]);

  const changeLifecycle = async (player, nextStatus) => {
    setBusyId(player.id);
    try {
      const prevStatus = player.status || "active";
      await base44.entities.Player.update(player.id, {
        status: nextStatus,
        active: nextStatus === "active",
      });

      const action =
        nextStatus === "archived"
          ? "Player Archived"
          : prevStatus === "archived" && nextStatus === "active"
            ? "Player Restored"
            : "Admin Edited Player";

      await appendProgramAudit({
        action,
        player_id: player.id,
        player_name: player.name,
        notes: `Changed lifecycle status from "${prevStatus}" to "${nextStatus}" (permanent history preserved).`,
      });

      toast({ title: `${player.name} → ${nextStatus}` });
      await onReload?.();
    } catch {
      toast({ title: "Could not update player status", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  const handleManualAdd = async (e) => {
    e?.preventDefault?.();
    if (!addForm.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    setSavingAdd(true);
    try {
      const cleanEmail = addForm.email.trim().toLowerCase();

      if (addType === "player") {
        const created = await base44.entities.Player.create({
          name: addForm.name.trim(),
          status: "active",
          active: true,
          graduation_year: addForm.graduation_year.trim(),
          current_school: addForm.current_school.trim(),
          school: addForm.current_school.trim(),
          player_email: cleanEmail,
          player_phone: addForm.phone.trim(),
          owner_emails: cleanEmail,
        });
        await appendProgramAudit({
          action: "Admin Edited Player",
          player_id: created?.id || "",
          player_name: addForm.name.trim(),
          notes: "Manually added player to program archive.",
        });
      }

      if (cleanEmail && (addType === "coach" || addType === "parent" || addType === "player")) {
        const roles = [addType];
        const caps = deriveCapabilities(roles, {});
        await base44.entities.UserPermission.create({
          tenant_slug: "bwball",
          user_email: cleanEmail,
          roles,
          team_ids: [],
          base_role: legacyLevelForRoles(roles),
          scope: "program",
          ...caps,
        }).catch(() => {});

        if (addType !== "player") {
          await appendProgramAudit({
            action: "Admin Edited Player",
            player_name: addForm.name.trim(),
            notes: `Manually added ${addType} (${cleanEmail}) to BWBall.club permissions.`,
          });
        }
      }

      toast({ title: `${addType.charAt(0).toUpperCase() + addType.slice(1)} added`, description: addForm.name.trim() });
      setAddForm({ name: "", email: "", phone: "", graduation_year: "", current_school: "" });
      setAddOpen(false);
      await onReload?.();
    } catch {
      toast({ title: "Could not add record", variant: "destructive" });
    } finally {
      setSavingAdd(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Player Lifecycle Section */}
      <div className="border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <p className="eyebrow text-accent">Archival Lifecycle (Never Permanently Deleted)</p>
            <h3 className="display mt-1 text-xl">Active, Alumni &amp; Archived Players</h3>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setAddOpen(true);
            }}
            className={BTN.accent}
          >
            <Plus className="h-3.5 w-3.5" />
            Manual Add Person
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/20 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {["all", "active", "alumni", "archived"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setStatusFilter(st);
                }}
                className={cn(
                  "border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]",
                  statusFilter === st
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={playerQuery}
              onChange={(e) => setPlayerQuery(e.target.value)}
              placeholder="Search players…"
              className={cn(INPUT, "pl-8 py-1.5 text-xs")}
            />
          </div>
        </div>

        <div className="max-h-[420px] divide-y divide-border overflow-y-auto">
          {filteredPlayers.length ? (
            filteredPlayers.map((p) => {
              const st = String(p.status || "active").toLowerCase();
              const isBusy = busyId === p.id;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{p.name}</p>
                      <span
                        className={cn(
                          "border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em]",
                          STATUS_STYLE[st] || STATUS_STYLE.active
                        )}
                      >
                        {st}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {[
                        p.graduation_year ? `Class of ${p.graduation_year}` : "",
                        p.current_school || p.school,
                        p.guardian_names ? `Parents: ${p.guardian_names}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Permanent club record"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {st === "archived" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          changeLifecycle(p, "active");
                        }}
                        className={cn(BTN.accent, "px-2.5 py-1 text-[10px]")}
                      >
                        {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                        Restore Active
                      </button>
                    ) : (
                      <>
                        {st !== "active" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.preventDefault();
                              changeLifecycle(p, "active");
                            }}
                            className={cn(BTN.ghost, "px-2.5 py-1 text-[10px]")}
                          >
                            <UserCheck className="h-3 w-3" /> Active
                          </button>
                        ) : null}
                        {st !== "alumni" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.preventDefault();
                              changeLifecycle(p, "alumni");
                            }}
                            className={cn(BTN.ghost, "px-2.5 py-1 text-[10px]")}
                          >
                            <GraduationCap className="h-3 w-3" /> Alumni
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.preventDefault();
                            changeLifecycle(p, "archived");
                          }}
                          className={cn(BTN.ghost, "px-2.5 py-1 text-[10px]")}
                        >
                          <Archive className="h-3 w-3" /> Archive
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="py-10 text-center text-xs text-muted-foreground">No players match this filter.</p>
          )}
        </div>
      </div>

      {/* Historical Audit Log */}
      <div className="border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <p className="eyebrow text-accent">Append-Only Program History</p>
            <h3 className="display mt-1 text-xl">Historical Audit Log ({filteredAudit.length})</h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="Search audit log…"
              className={cn(INPUT, "pl-8 py-1.5 text-xs")}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/30 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Player</th>
                <th className="px-4 py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAudit.length ? (
                filteredAudit.map((row) => {
                  const dt = formatDateTime(row.timestamp || row.created_date);
                  return (
                    <tr key={row.id} className="hover:bg-secondary/20">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px]">{dt.date}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                        {dt.time}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-medium">{row.actor_name || row.actor_email || "—"}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span className="border border-accent/40 bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-accent">
                          {row.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-semibold">{row.player_name || "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{row.notes || "—"}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No historical audit entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Add Person Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Manually Add Person</DialogTitle>
            <DialogDescription>
              Add a Player, Coach, or Parent directly to the Big Walnut program archive.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3">
            <div>
              <label className={LABEL}>Role</label>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {["player", "coach", "parent"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setAddType(t);
                    }}
                    className={cn(
                      "border py-2 text-xs font-semibold capitalize",
                      addType === t
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border text-muted-foreground"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={LABEL}>Full Name *</label>
              <input
                value={addForm.name}
                onChange={(e) => setAddForm((c) => ({ ...c, name: e.target.value }))}
                className={INPUT}
                placeholder="e.g. Jordan Miller"
              />
            </div>
            <div>
              <label className={LABEL}>Email {addType !== "player" ? "*" : "(Optional)"}</label>
              <input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((c) => ({ ...c, email: e.target.value }))}
                className={INPUT}
                placeholder="name@example.com"
              />
            </div>
            <div>
              <label className={LABEL}>Phone (Optional)</label>
              <input
                type="tel"
                value={addForm.phone}
                onChange={(e) => setAddForm((c) => ({ ...c, phone: e.target.value }))}
                className={INPUT}
              />
            </div>
            {addType === "player" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Current School</label>
                  <input
                    value={addForm.current_school}
                    onChange={(e) => setAddForm((c) => ({ ...c, current_school: e.target.value }))}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label className={LABEL}>Graduation Year</label>
                  <input
                    value={addForm.graduation_year}
                    onChange={(e) => setAddForm((c) => ({ ...c, graduation_year: e.target.value }))}
                    className={INPUT}
                    placeholder="e.g. 2031"
                  />
                </div>
              </div>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className={BTN.ghost}>
                Cancel
              </button>
              <button
                type="button"
                disabled={savingAdd}
                onClick={handleManualAdd}
                className={BTN.accent}
              >
                {savingAdd ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Add {addType}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
