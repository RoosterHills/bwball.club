import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMembership } from "@/hooks/useMembership";
import { LoadingBlock } from "@/components/site/Loading";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { callTeamForms, fmtDue, parseAnswers } from "@/lib/teamForms";

const choiceList = (options) =>
  String(options || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function FieldInput({ field, value, athletes, onChange }) {
  if (field.field_type === "select") {
    return (
      <select className={INPUT} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose one</option>
        {choiceList(field.options).map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    );
  }
  if (field.field_type === "yes_no") {
    return (
      <div className="flex gap-2">
        {["yes", "no"].map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`flex-1 border px-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] ${
              value === option ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    );
  }
  if (field.field_type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value === "yes"} onChange={(event) => onChange(event.target.checked ? "yes" : "")} />
        Yes
      </label>
    );
  }
  if (field.field_type === "player_picker") {
    return (
      <select className={INPUT} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose your athlete</option>
        {athletes.map((athlete) => (
          <option key={athlete.id} value={athlete.id}>{athlete.name}</option>
        ))}
      </select>
    );
  }
  return (
    <input
      className={INPUT}
      type={field.field_type === "number" ? "number" : "text"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function Confirmation({ form, submission, onReported }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const report = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await callTeamForms("report_payment", { submission_id: submission.id });
      onReported(data.submission);
    } catch (err) {
      setError(err.message || "Could not save that.");
    } finally {
      setBusy(false);
    }
  };
  const paid = submission.payment_status === "dues_paid";
  const pending = submission.payment_status === "dues_pending";

  return (
    <div className="border border-border bg-card p-5 sm:p-6">
      <p className="eyebrow text-accent">Received</p>
      <h2 className="display mt-2 text-3xl">You’re on the list</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {form.team_name ? `${form.team_name} has ` : "The team has "}your answers
        {submission.player_name ? ` for ${submission.player_name}` : ""}.
      </p>
      {form.has_dues ? (
        <div className="mt-5 border border-border p-4">
          <p className="text-sm font-semibold">{form.amount_label || "Team dues"}</p>
          {form.dues_note ? <p className="mt-1 text-sm text-muted-foreground">{form.dues_note}</p> : null}
          <p className={`mt-3 text-sm font-semibold ${paid ? "text-accent" : ""}`}>
            {paid ? "Dues paid" : "Dues pending"}
          </p>
          {pending && form.payment_method === "cash_check_instructions" ? (
            <p className="mt-3 whitespace-pre-wrap text-sm">{form.payment_instructions}</p>
          ) : null}
          {pending && form.payment_url && form.payment_method !== "cash_check_instructions" ? (
            <a href={form.payment_url} target="_blank" rel="noreferrer" className={`${BTN.accent} mt-4`}>
              {form.payment_method === "subpar_payment" ? "Pay team dues" : "Open payment link"}
            </a>
          ) : null}
          {pending ? (
            <div className="mt-4">
              <button type="button" className={BTN.ghost} disabled={busy || submission.family_reported_paid} onClick={report}>
                {submission.family_reported_paid ? "Payment submitted" : busy ? "Saving…" : "I’ve submitted payment"}
              </button>
              <p className="mt-2 text-xs text-muted-foreground">
                {submission.family_reported_paid
                  ? "The coach still confirms this in the team records."
                  : "This tells the coach you sent it. They confirm the dues."}
              </p>
            </div>
          ) : null}
          {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

export default function TeamFormPage() {
  const { formId } = useParams();
  const { user, isAuthenticated, isLoadingAuth } = useMembership();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({});
  const [name, setName] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setError("");
    callTeamForms("get_form", { form_id: formId })
      .then((data) => {
        if (!alive) return;
        setPack(data);
        if (data.submission) setAnswers(parseAnswers(data.submission.answers));
      })
      .catch((err) => {
        if (alive) setError(err.message || "That form is not available.");
      });
    return () => {
      alive = false;
    };
  }, [formId]);

  useEffect(() => {
    if (user?.full_name) setName((current) => current || user.full_name);
  }, [user?.full_name]);

  if (isLoadingAuth || (!pack && !error)) return <LoadingBlock label="Opening the form" />;
  if (error || !pack?.form) {
    return (
      <div className="shell py-16">
        <div className="mx-auto max-w-lg border border-border bg-card p-8 text-center">
          <h1 className="display text-2xl">Form unavailable</h1>
          <p className="mt-3 text-sm text-muted-foreground">{error || "That form is not open."}</p>
          <Link to="/dashboard" className={`${BTN.ghost} mt-5`}>Back to my clubhouse</Link>
        </div>
      </div>
    );
  }

  const { form, athletes = [] } = pack;
  const closed = form.status !== "open";
  const hasPicker = (form.fields || []).some((field) => field.field_type === "player_picker");
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = await callTeamForms("submit", {
        form_id: form.id,
        submitter_name: name,
        player_id: playerId,
        answers,
      });
      setPack((current) => ({ ...current, submission: data.submission }));
    } catch (err) {
      setError(err.message || "Could not submit.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="shell max-w-xl py-8 sm:py-12">
      <p className="eyebrow text-accent">{form.team_name || "Team form"}</p>
      <h1 className="display mt-2 text-3xl sm:text-4xl">{form.title}</h1>
      {form.due_date ? <p className="mt-2 text-sm text-muted-foreground">Due {fmtDue(form.due_date)}</p> : null}
      {form.description ? <p className="mt-4 text-sm leading-relaxed text-foreground/80">{form.description}</p> : null}
      {form.has_dues && form.amount_label ? (
        <p className="mt-4 border-l-4 border-accent pl-3 text-sm">
          <span className="font-semibold">{form.amount_label}</span>
          {form.dues_note ? <span className="mt-1 block text-muted-foreground">{form.dues_note}</span> : null}
        </p>
      ) : null}

      {pack.submission ? (
        <div className="mt-6">
          <Confirmation
            form={form}
            submission={pack.submission}
            onReported={(submission) => setPack((current) => ({ ...current, submission }))}
          />
        </div>
      ) : closed ? (
        <p className="mt-6 border border-border bg-card px-4 py-5 text-sm">This form is closed.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          {!isAuthenticated ? (
            <div className="border border-border bg-card p-4 text-sm">
              Sign in to submit. Your name and email come from your account.
              <Link to="/login" className={`${BTN.accent} mt-3`}>Sign in</Link>
            </div>
          ) : (
            <>
              <label className="block">
                <span className={LABEL}>Your name</span>
                <input className={INPUT} value={name} onChange={(event) => setName(event.target.value)} required />
              </label>
              <label className="block">
                <span className={LABEL}>Email</span>
                <input className={INPUT} value={user?.email || ""} readOnly />
              </label>
              {!hasPicker && athletes.length ? (
                <label className="block">
                  <span className={LABEL}>Athlete</span>
                  <select className={INPUT} value={playerId} onChange={(event) => setPlayerId(event.target.value)}>
                    <option value="">Choose your athlete</option>
                    {athletes.map((athlete) => (
                      <option key={athlete.id} value={athlete.id}>{athlete.name}</option>
                    ))}
                  </select>
                </label>
              ) : null}
              {(form.fields || []).map((field) => (
                <label key={field.key} className="block">
                  <span className={LABEL}>
                    {field.label}
                    {field.required ? " *" : ""}
                  </span>
                  <FieldInput
                    field={field}
                    athletes={athletes}
                    value={answers[field.key] || ""}
                    onChange={(value) => setAnswers((current) => ({ ...current, [field.key]: value }))}
                  />
                </label>
              ))}
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <button type="submit" className={`${BTN.accent} w-full sm:w-auto`} disabled={saving}>
                {saving ? "Sending…" : "Submit"}
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
