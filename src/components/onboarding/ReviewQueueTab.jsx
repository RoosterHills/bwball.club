import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Edit3,
  GitMerge,
  Loader2,
  XCircle,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  ROLE_LABEL_MAP,
  appendProgramAudit,
  findDuplicatePlayers,
  mergePayloadFromSubmission,
  playerPayloadFromSubmission,
  submissionFullName,
} from "@/lib/onboarding";
import { deriveCapabilities, legacyLevelForRoles } from "@/lib/permissions";

const STATUS_BADGE = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
  merged: "border-blue-500/40 bg-blue-500/10 text-blue-700",
  rejected: "border-red-500/40 bg-red-500/10 text-red-700",
  archived: "border-border bg-secondary text-muted-foreground",
};

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

async function upsertPermissionForEmail(email, roleToAdd) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return;
  const existing = rows(
    await base44.entities.UserPermission.filter({ tenant_slug: "bwball", user_email: clean })
  );
  const current = existing[0];
  const mappedRole = roleToAdd === "staff" || roleToAdd === "alumni" ? "parent" : roleToAdd;
  const nextRoles = [...new Set([...(current?.roles || []), mappedRole])];
  const caps = deriveCapabilities(nextRoles, current || {});
  const payload = {
    tenant_slug: "bwball",
    user_email: clean,
    roles: nextRoles,
    team_ids: current?.team_ids?.length ? current.team_ids : [],
    base_role: legacyLevelForRoles(nextRoles),
    scope: current?.scope || "program",
    ...caps,
  };
  if (current?.id) {
    await base44.entities.UserPermission.update(current.id, payload);
  } else {
    await base44.entities.UserPermission.create(payload);
  }
}

export default function ReviewQueueTab({
  submissions = [],
  players = [],
  sports = [],
  onReload,
}) {
  const { toast } = useToast();
  const [filter, setFilter] = useState("pending");
  const [busyId, setBusyId] = useState("");
  const [editingSub, setEditingSub] = useState(null);
  const [mergingSub, setMergingSub] = useState(null);
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");

  const visible = useMemo(
    () => (filter === "all" ? submissions : submissions.filter((s) => (s.status || "pending") === filter)),
    [submissions, filter]
  );

  const approveSubmission = async (sub, notes = "") => {
    setBusyId(sub.id);
    try {
      const me = await base44.auth.me().catch(() => null);
      const fullName = submissionFullName(sub);
      const isPlayerRecord =
        sub.submission_type === "player" ||
        sub.submission_type === "parent" ||
        sub.submission_type === "alumni";

      let createdPlayerId = "";
      if (isPlayerRecord) {
        const playerPayload = playerPayloadFromSubmission(sub, sports);
        const created = await base44.entities.Player.create(playerPayload);
        createdPlayerId = created?.id || "";
      }

      // Grant appropriate UserPermission entries
      if (sub.parent1_email) await upsertPermissionForEmail(sub.parent1_email, "parent");
      if (sub.parent2_email) await upsertPermissionForEmail(sub.parent2_email, "parent");
      if (sub.player_email) {
        await upsertPermissionForEmail(
          sub.player_email,
          sub.submission_type === "coach" ? "coach" : sub.submission_type === "player" ? "player" : "parent"
        );
      }

      await base44.entities.RegistrationSubmission.update(sub.id, {
        status: "approved",
        matched_player_id: createdPlayerId,
        reviewed_by_email: String(me?.email || "").toLowerCase(),
        reviewed_at: new Date().toISOString(),
        review_notes: notes || sub.review_notes || "",
      });

      await appendProgramAudit({
        action: "Admin Edited Player",
        player_id: createdPlayerId,
        player_name: fullName,
        notes: `Approved ${sub.submission_type} registration${notes ? ` — ${notes}` : ""}. Created profile & permissions.`,
      });

      toast({ title: "Registration approved", description: `${fullName} added to the program archive.` });
      setEditingSub(null);
      await onReload?.();
    } catch {
      toast({ title: "Could not approve registration", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  const confirmMerge = async () => {
    if (!mergingSub || !mergeTargetId) {
      toast({ title: "Select an existing player to merge into", variant: "destructive" });
      return;
    }
    const target = players.find((p) => p.id === mergeTargetId);
    if (!target) return;

    setBusyId(mergingSub.id);
    try {
      const me = await base44.auth.me().catch(() => null);
      const patch = mergePayloadFromSubmission(target, mergingSub);
      await base44.entities.Player.update(target.id, patch);

      if (mergingSub.parent1_email) await upsertPermissionForEmail(mergingSub.parent1_email, "parent");
      if (mergingSub.parent2_email) await upsertPermissionForEmail(mergingSub.parent2_email, "parent");
      if (mergingSub.player_email) await upsertPermissionForEmail(mergingSub.player_email, "player");

      await base44.entities.RegistrationSubmission.update(mergingSub.id, {
        status: "merged",
        matched_player_id: target.id,
        reviewed_by_email: String(me?.email || "").toLowerCase(),
        reviewed_at: new Date().toISOString(),
        review_notes: reviewNotes || `Merged into existing Player "${target.name}".`,
      });

      await appendProgramAudit({
        action: "Player Merged",
        player_id: target.id,
        player_name: target.name,
        notes: `Merged registration for "${submissionFullName(mergingSub)}" into existing profile without overwriting historical stats or trading cards.`,
      });

      toast({
        title: "Duplicate merged safely",
        description: `Updated ${target.name} while preserving all historical stats & trading cards.`,
      });
      setMergingSub(null);
      setMergeTargetId("");
      setReviewNotes("");
      await onReload?.();
    } catch {
      toast({ title: "Could not merge duplicate", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  const setStatus = async (sub, nextStatus) => {
    setBusyId(sub.id);
    try {
      const me = await base44.auth.me().catch(() => null);
      await base44.entities.RegistrationSubmission.update(sub.id, {
        status: nextStatus,
        reviewed_by_email: String(me?.email || "").toLowerCase(),
        reviewed_at: new Date().toISOString(),
      });
      toast({ title: `Submission marked ${nextStatus}`, description: submissionFullName(sub) });
      await onReload?.();
    } catch {
      toast({ title: "Could not update submission", variant: "destructive" });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {["pending", "approved", "merged", "rejected", "archived", "all"].map((key) => {
          const count =
            key === "all"
              ? submissions.length
              : submissions.filter((s) => (s.status || "pending") === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setFilter(key);
              }}
              className={cn(
                "border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                filter === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-accent hover:text-accent"
              )}
            >
              {key} ({count})
            </button>
          );
        })}
      </div>

      {/* Submission Cards */}
      {visible.length ? (
        <div className="space-y-3">
          {visible.map((sub) => {
            const fullName = submissionFullName(sub);
            const dupes = findDuplicatePlayers(sub, players);
            const isBusy = busyId === sub.id;
            const isPending = (sub.status || "pending") === "pending";

            return (
              <div key={sub.id} className="border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="display text-xl">{fullName}</h4>
                      {sub.preferred_name ? (
                        <span className="text-xs text-muted-foreground">(&ldquo;{sub.preferred_name}&rdquo;)</span>
                      ) : null}
                      <span
                        className={cn(
                          "border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em]",
                          STATUS_BADGE[sub.status] || STATUS_BADGE.pending
                        )}
                      >
                        {sub.status || "pending"}
                      </span>
                      <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                        {ROLE_LABEL_MAP[sub.submission_type] || sub.submission_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[
                        sub.current_school,
                        sub.grade_level,
                        sub.graduation_year ? `Class of ${sub.graduation_year}` : "",
                        sub.date_of_birth ? `DOB ${sub.date_of_birth}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Program Member Submission"}
                    </p>
                  </div>

                  {isPending ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          approveSubmission(sub);
                        }}
                        className={cn(BTN.accent, "px-3 py-1.5 text-[10px]")}
                      >
                        {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          setEditingSub({ ...sub });
                        }}
                        className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                      >
                        <Edit3 className="h-3 w-3" /> Edit &amp; Approve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          setMergingSub(sub);
                          setMergeTargetId(dupes[0]?.id || "");
                          setReviewNotes("");
                        }}
                        className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                      >
                        <GitMerge className="h-3 w-3" /> Merge Duplicate
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          setStatus(sub, "rejected");
                        }}
                        className="inline-flex items-center gap-1 border border-red-500/40 px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-red-700 hover:bg-red-500/10"
                      >
                        <XCircle className="h-3 w-3" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={(e) => {
                          e.preventDefault();
                          setStatus(sub, "archived");
                        }}
                        className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                      >
                        <Archive className="h-3 w-3" /> Archive
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Duplicate Warning Banner */}
                {dupes.length && isPending ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-amber-500/50 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        <strong>Possible existing player match:</strong>{" "}
                        {dupes
                          .map((d) => `${d.name}${d.graduation_year ? ` ('${String(d.graduation_year).slice(-2)})` : ""}`)
                          .join(", ")}
                        . Use <strong>Merge Duplicate</strong> to preserve historical stats &amp; trading cards.
                      </span>
                    </div>
                  </div>
                ) : null}

                {/* Details Grid */}
                <div className="mt-4 grid gap-3 border-t border-border pt-3 text-xs sm:grid-cols-3">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Physical &amp; Preferences
                    </p>
                    <p className="mt-1">
                      Height/Weight: {[sub.height, sub.weight].filter(Boolean).join(" / ") || "—"}
                    </p>
                    <p>Sports: {(sub.sports_interested || []).join(", ") || "—"}</p>
                    {sub.throwing_hand || sub.batting_hand ? (
                      <p>Throws/Bats: {sub.throwing_hand || "—"} / {sub.batting_hand || "—"}</p>
                    ) : null}
                    {sub.preferred_baseball_positions?.length ? (
                      <p>Baseball Prefs: {sub.preferred_baseball_positions.join(", ")}</p>
                    ) : null}
                    {sub.preferred_basketball_positions?.length ? (
                      <p>Basketball Prefs: {sub.preferred_basketball_positions.join(", ")}</p>
                    ) : null}
                  </div>

                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Family &amp; Contacts
                    </p>
                    {sub.parent1_name ? (
                      <p className="mt-1">
                        <strong>P1:</strong> {sub.parent1_name} ({sub.parent1_email}
                        {sub.parent1_phone ? ` · ${sub.parent1_phone}` : ""})
                      </p>
                    ) : null}
                    {sub.parent2_name ? (
                      <p>
                        <strong>P2:</strong> {sub.parent2_name} ({sub.parent2_email}
                        {sub.parent2_phone ? ` · ${sub.parent2_phone}` : ""})
                      </p>
                    ) : null}
                    {sub.player_email || sub.player_phone ? (
                      <p>
                        <strong>Direct:</strong> {[sub.player_email, sub.player_phone].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Permissions
                    </p>
                    <p className="mt-1">Photos: {sub.allow_photos !== false ? "Allowed" : "No"}</p>
                    <p>Trading Cards: {sub.allow_trading_cards !== false ? "Allowed" : "No"}</p>
                    <p>Profile Visibility: {sub.allow_profile_visibility !== false ? "Allowed" : "Private"}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-border bg-card py-12 text-center text-xs text-muted-foreground">
          No {filter === "all" ? "" : filter} registration submissions right now.
        </div>
      )}

      {/* Edit & Approve Modal */}
      <Dialog open={Boolean(editingSub)} onOpenChange={(o) => !o && setEditingSub(null)}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Edit &amp; Approve Registration</DialogTitle>
            <DialogDescription>
              Adjust any spelling, graduation year, or contact details before creating the permanent player record.
            </DialogDescription>
          </DialogHeader>
          {editingSub ? (
            <div className="mt-2 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>First Name</label>
                  <input
                    value={editingSub.first_name || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, first_name: e.target.value }))}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label className={LABEL}>Last Name</label>
                  <input
                    value={editingSub.last_name || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, last_name: e.target.value }))}
                    className={INPUT}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={LABEL}>Current School</label>
                  <input
                    value={editingSub.current_school || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, current_school: e.target.value }))}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label className={LABEL}>Grade Level</label>
                  <input
                    value={editingSub.grade_level || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, grade_level: e.target.value }))}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label className={LABEL}>Graduation Year</label>
                  <input
                    value={editingSub.graduation_year || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, graduation_year: e.target.value }))}
                    className={INPUT}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Parent #1 Email</label>
                  <input
                    value={editingSub.parent1_email || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, parent1_email: e.target.value }))}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label className={LABEL}>Parent #1 Phone</label>
                  <input
                    value={editingSub.parent1_phone || ""}
                    onChange={(e) => setEditingSub((c) => ({ ...c, parent1_phone: e.target.value }))}
                    className={INPUT}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Review Notes</label>
                <input
                  value={editingSub.review_notes || ""}
                  onChange={(e) => setEditingSub((c) => ({ ...c, review_notes: e.target.value }))}
                  placeholder="Optional admin note for the audit trail"
                  className={INPUT}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingSub(null)} className={BTN.ghost}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === editingSub.id}
                  onClick={async (e) => {
                    e.preventDefault();
                    await base44.entities.RegistrationSubmission.update(editingSub.id, {
                      first_name: editingSub.first_name,
                      last_name: editingSub.last_name,
                      current_school: editingSub.current_school,
                      grade_level: editingSub.grade_level,
                      graduation_year: editingSub.graduation_year,
                      parent1_email: editingSub.parent1_email,
                      parent1_phone: editingSub.parent1_phone,
                    });
                    await approveSubmission(editingSub, editingSub.review_notes || "Edited & approved");
                  }}
                  className={BTN.accent}
                >
                  Save &amp; Approve
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Merge Duplicate Modal */}
      <Dialog open={Boolean(mergingSub)} onOpenChange={(o) => !o && setMergingSub(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Merge Into Existing Player</DialogTitle>
            <DialogDescription>
              Updates contact, physical, and preferred-position fields on the chosen Player record
              without overwriting any historical stats, photos, jersey numbers, or trading cards.
            </DialogDescription>
          </DialogHeader>
          {mergingSub ? (
            <div className="mt-2 space-y-4">
              <div>
                <label htmlFor="merge-target" className={LABEL}>Existing Player Record</label>
                <select
                  id="merge-target"
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className={INPUT}
                >
                  <option value="">Choose player…</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.graduation_year ? `(Class of ${p.graduation_year})` : ""} — [{p.status || "active"}]
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="merge-notes" className={LABEL}>Merge Notes</label>
                <input
                  id="merge-notes"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Optional note for audit trail"
                  className={INPUT}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMergingSub(null)} className={BTN.ghost}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!mergeTargetId || busyId === mergingSub.id}
                  onClick={(e) => {
                    e.preventDefault();
                    confirmMerge();
                  }}
                  className={BTN.accent}
                >
                  <GitMerge className="h-3.5 w-3.5" />
                  Confirm Safe Merge
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
