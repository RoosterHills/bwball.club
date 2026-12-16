import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCollection } from "@/hooks/useSiteData";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { TeamFormStrip } from "@/components/forms/TeamFormNotices";
import {
  FIELD_TYPES,
  FORM_TYPES,
  blankField,
  blankForm,
  callTeamForms,
  csvFor,
  fmtDue,
  parseAnswers,
  paymentLabel,
  shareUrl,
} from "@/lib/teamForms";

const selectClass = INPUT;

function moveItem(list, index, direction) {
  const next = index + direction;
  if (next < 0 || next >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(next, 0, item);
  return copy;
}

function Editor({ teams, lockedTeamId, initial, onCancel, onSaved }) {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const data = await callTeamForms("save_form", { form: draft });
      onSaved(data.form);
    } catch (err) {
      setError(err.message || "Could not save that form.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className={LABEL}>Team</span>
          <select
            className={selectClass}
            value={draft.team_id}
            disabled={Boolean(lockedTeamId)}
            onChange={(event) => set({ team_id: event.target.value })}
          >
            <option value="">Choose a team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {[team.age_group, team.name].filter(Boolean).join(" ")}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className={LABEL}>Title</span>
          <input className={INPUT} value={draft.title} onChange={(event) => set({ title: event.target.value })} placeholder="Spring Season Team Dues" />
        </label>
        <label className="block sm:col-span-2">
          <span className={LABEL}>Note for families</span>
          <textarea className={INPUT} rows={3} value={draft.description} onChange={(event) => set({ description: event.target.value })} />
        </label>
        <label className="block">
          <span className={LABEL}>Kind</span>
          <select className={selectClass} value={draft.form_type} onChange={(event) => set({ form_type: event.target.value })}>
            {FORM_TYPES.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>Status</span>
          <select className={selectClass} value={draft.status} onChange={(event) => set({ status: event.target.value })}>
            <option value="draft">Draft</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>Due date</span>
          <input className={INPUT} type="date" value={draft.due_date || ""} onChange={(event) => set({ due_date: event.target.value })} />
        </label>
        <label className="block">
          <span className={LABEL}>Who can open it</span>
          <select className={selectClass} value={draft.visibility} onChange={(event) => set({ visibility: event.target.value })}>
            <option value="team_members">Families on this team</option>
            <option value="public_link">Anyone with the link, after they sign in</option>
          </select>
        </label>
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">Questions</p>
          <button type="button" className={BTN.ghost} onClick={() => set({ fields: [...draft.fields, blankField()] })}>
            Add question
          </button>
        </div>
        <div className="mt-3 space-y-3">
          {draft.fields.map((field, index) => (
            <div key={field.key} className="grid gap-2 border border-border p-3 sm:grid-cols-[1fr_160px_auto]">
              <input
                className={INPUT}
                value={field.label}
                placeholder="Question"
                onChange={(event) => {
                  const fields = [...draft.fields];
                  fields[index] = { ...field, label: event.target.value };
                  set({ fields });
                }}
              />
              <select
                className={selectClass}
                value={field.field_type}
                onChange={(event) => {
                  const fields = [...draft.fields];
                  fields[index] = { ...field, field_type: event.target.value };
                  set({ fields });
                }}
              >
                {FIELD_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(event) => {
                      const fields = [...draft.fields];
                      fields[index] = { ...field, required: event.target.checked };
                      set({ fields });
                    }}
                  />
                  Required
                </label>
                <button type="button" className={BTN.small} onClick={() => set({ fields: moveItem(draft.fields, index, -1) })}>Up</button>
                <button type="button" className={BTN.small} onClick={() => set({ fields: moveItem(draft.fields, index, 1) })}>Down</button>
                <button type="button" className={BTN.small} onClick={() => set({ fields: draft.fields.filter((item) => item.key !== field.key) })}>Remove</button>
              </div>
              {field.field_type === "select" ? (
                <input
                  className={`${INPUT} sm:col-span-3`}
                  value={field.options}
                  placeholder="Choices, separated by commas. Example: YS, YM, YL, AS, AM, AL"
                  onChange={(event) => {
                    const fields = [...draft.fields];
                    fields[index] = { ...field, options: event.target.value };
                    set({ fields });
                  }}
                />
              ) : null}
            </div>
          ))}
          {!draft.fields.length ? (
            <p className="text-xs text-muted-foreground">No custom questions yet. Dues can still be collected on their own.</p>
          ) : null}
        </div>
      </div>

      <div className="border border-border p-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={Boolean(draft.has_dues)} onChange={(event) => set({ has_dues: event.target.checked })} />
          Collect team dues
        </label>
        {draft.has_dues ? (
          <div className="mt-3 grid gap-3">
            <label className="block">
              <span className={LABEL}>Amount label</span>
              <input className={INPUT} value={draft.amount_label} placeholder="$125 Season Dues" onChange={(event) => set({ amount_label: event.target.value })} />
            </label>
            <label className="block">
              <span className={LABEL}>What it covers</span>
              <input className={INPUT} value={draft.dues_note} placeholder="Covers tournament entry and spring jerseys" onChange={(event) => set({ dues_note: event.target.value })} />
            </label>
            <label className="block">
              <span className={LABEL}>How families pay</span>
              <select className={selectClass} value={draft.payment_method} onChange={(event) => set({ payment_method: event.target.value })}>
                <option value="subpar_payment">SubPar payment link</option>
                <option value="external_url">Another payment link</option>
                <option value="cash_check_instructions">Cash or check instructions</option>
              </select>
            </label>
            {draft.payment_method === "cash_check_instructions" ? (
              <label className="block">
                <span className={LABEL}>Instructions</span>
                <textarea className={INPUT} rows={3} value={draft.payment_instructions} onChange={(event) => set({ payment_instructions: event.target.value })} />
              </label>
            ) : (
              <label className="block">
                <span className={LABEL}>{draft.payment_method === "subpar_payment" ? "SubPar payment link" : "Payment link"}</span>
                <input className={INPUT} value={draft.payment_url} placeholder="https://" onChange={(event) => set({ payment_url: event.target.value })} />
              </label>
            )}
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={BTN.accent} disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save form"}
        </button>
        <button type="button" className={BTN.ghost} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Tracker({ formId }) {
  const { toast } = useToast();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setPack(await callTeamForms("list_submissions", { form_id: formId }));
    } catch (err) {
      setError(err.message || "Could not load responses.");
    }
  }, [formId]);

  useEffect(() => {
    load();
  }, [load]);

  const markPaid = async (submissionId) => {
    setBusyId(submissionId);
    try {
      await callTeamForms("mark_paid", { submission_id: submissionId });
      await load();
      toast({ title: "Dues marked paid" });
    } catch (err) {
      toast({ title: "Could not update dues", description: err.message });
    } finally {
      setBusyId("");
    }
  };

  const download = () => {
    if (!pack?.form) return;
    const blob = new Blob([csvFor(pack.form, pack.submissions)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${pack.form.title || "team-form"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!pack) return <p className="text-sm text-muted-foreground">Loading responses…</p>;
  const fields = pack.form?.fields || [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{pack.submissions.length} responses</p>
        <button type="button" className={BTN.ghost} onClick={download}>Download spreadsheet</button>
      </div>
      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              <th className="eyebrow px-3 py-2 text-muted-foreground">Family</th>
              <th className="eyebrow px-3 py-2 text-muted-foreground">Athlete</th>
              <th className="eyebrow px-3 py-2 text-muted-foreground">Dues</th>
              {fields.map((field) => (
                <th key={field.key} className="eyebrow px-3 py-2 text-muted-foreground">{field.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pack.submissions.map((row) => {
              const answers = parseAnswers(row.answers);
              return (
                <tr key={row.id} className="border-b border-border/70 align-top last:border-0">
                  <td className="px-3 py-3">
                    <p className="font-medium">{row.submitter_name || "Family"}</p>
                    <p className="text-[11px] text-muted-foreground">{row.submitter_email}</p>
                  </td>
                  <td className="px-3 py-3">{row.player_name || "—"}</td>
                  <td className="px-3 py-3">
                    <p className={row.payment_status === "dues_paid" ? "font-semibold text-accent" : ""}>
                      {paymentLabel(row.payment_status)}
                    </p>
                    {row.family_reported_paid && row.payment_status === "dues_pending" ? (
                      <p className="mt-1 text-[11px] text-muted-foreground">Family says this is paid</p>
                    ) : null}
                    {row.payment_status === "dues_pending" ? (
                      <button type="button" className={`${BTN.small} mt-2 block`} disabled={busyId === row.id} onClick={() => markPaid(row.id)}>
                        {busyId === row.id ? "Saving…" : "Mark dues paid"}
                      </button>
                    ) : null}
                  </td>
                  {fields.map((field) => (
                    <td key={field.key} className="px-3 py-3 text-xs">
                      {field.field_type === "player_picker"
                        ? row.player_name || answers[field.key] || "—"
                        : field.field_type === "checkbox"
                          ? answers[field.key] === "yes" ? "Yes" : "—"
                          : answers[field.key] || "—"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!pack.submissions.length ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">No responses yet.</p>
        ) : null}
      </div>
    </div>
  );
}

export default function TeamFormDesk({ team = null }) {
  const { toast } = useToast();
  const { items: teams } = useCollection("Team", "sort_order");
  const [desk, setDesk] = useState(null);
  const [editing, setEditing] = useState(null);
  const [trackingId, setTrackingId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await callTeamForms("list_manage", { team_id: team?.id || "" });
      setDesk(data);
      setError("");
    } catch (err) {
      setDesk({ can_manage: false, can_track: false, forms: [] });
      setError(err.message || "");
    }
  }, [team?.id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!desk) return null;
  if (!desk.can_manage && !desk.can_track) {
    return (
      <>
        {error && !team ? <p className="text-sm text-destructive">{error}</p> : null}
        {team ? <TeamFormStrip teamId={team.id} /> : null}
      </>
    );
  }

  const copyLink = async (id) => {
    try {
      await navigator.clipboard.writeText(shareUrl(id));
      toast({ title: "Link copied" });
    } catch {
      toast({ title: shareUrl(id) });
    }
  };

  return (
    <section className="border-t border-border pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-accent">Team forms</p>
          <h2 className="display mt-1 text-2xl">Forms and dues</h2>
        </div>
        {desk.can_manage ? (
          <button type="button" className={BTN.accent} onClick={() => { setEditing(blankForm(team?.id || "")); setTrackingId(""); }}>
            New form
          </button>
        ) : null}
      </div>
      {error && desk.can_manage ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      {editing ? (
        <div className="mt-4">
          <Editor
            teams={team ? [team] : teams}
            lockedTeamId={team?.id || ""}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSaved={(saved) => {
              setEditing(null);
              setTrackingId(saved.id);
              load();
              toast({ title: "Form saved" });
            }}
          />
        </div>
      ) : null}

      <div className="mt-4 space-y-2">
        {(desk.forms || []).map((form) => (
          <div key={form.id} className="border border-border bg-card px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{form.title}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {[form.team_name, form.status, form.due_date ? `Due ${fmtDue(form.due_date)}` : ""].filter(Boolean).join(" · ")}
                </p>
                {form.has_dues && form.amount_label ? (
                  <p className="mt-1 text-sm text-accent">{form.amount_label}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-3">
                {desk.can_manage ? (
                  <button type="button" className={BTN.small} onClick={() => { setEditing(form); setTrackingId(""); }}>Edit</button>
                ) : null}
                <button type="button" className={BTN.small} onClick={() => copyLink(form.id)}>Copy link</button>
                <Link to={`/forms/${form.id}`} className={BTN.small}>Open</Link>
                <button type="button" className={BTN.small} onClick={() => setTrackingId(trackingId === form.id ? "" : form.id)}>
                  {trackingId === form.id ? "Hide responses" : "Responses"}
                </button>
              </div>
            </div>
            {trackingId === form.id ? (
              <div className="mt-4">
                <Tracker formId={form.id} />
              </div>
            ) : null}
          </div>
        ))}
        {!desk.forms?.length && !editing ? (
          <p className="text-sm text-muted-foreground">{team ? "No forms for this team yet." : "No forms yet."}</p>
        ) : null}
      </div>
    </section>
  );
}
