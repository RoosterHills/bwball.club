import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { callTeamForms, fmtDue } from "@/lib/teamForms";

export function TeamFormNotices() {
  const [forms, setForms] = useState([]);

  useEffect(() => {
    let alive = true;
    callTeamForms("list_needed")
      .then((data) => {
        if (alive) setForms(Array.isArray(data.forms) ? data.forms : []);
      })
      .catch(() => {
        if (alive) setForms([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!forms.length) return null;

  return (
    <section className="border-b border-border bg-accent/[0.08]">
      <div className="shell space-y-2 py-4">
        <p className="eyebrow text-accent">Action needed</p>
        {forms.map((form) => (
          <Link
            key={form.id}
            to={`/forms/${form.id}`}
            className="flex flex-wrap items-center justify-between gap-2 border border-border bg-card px-4 py-3 text-sm hover:border-accent/60"
          >
            <span>
              <span className="block font-semibold">{form.title}</span>
              <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                {[form.team_name, form.needs_pay ? "Dues pending" : "Response needed", form.due_date ? `Due ${fmtDue(form.due_date)}` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Open</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function TeamFormStrip({ teamId }) {
  const [forms, setForms] = useState([]);

  useEffect(() => {
    if (!teamId) return undefined;
    let alive = true;
    callTeamForms("list_for_hub", { team_id: teamId })
      .then((data) => {
        if (alive) setForms(Array.isArray(data.forms) ? data.forms : []);
      })
      .catch(() => {
        if (alive) setForms([]);
      });
    return () => {
      alive = false;
    };
  }, [teamId]);

  if (!forms.length) return null;

  return (
    <section>
      <h2 className="display text-2xl">Open forms</h2>
      <div className="mt-3 space-y-2">
        {forms.map((form) => (
          <Link
            key={form.id}
            to={`/forms/${form.id}`}
            className="block border border-border bg-card px-4 py-3 hover:border-accent/60"
          >
            <span className="block text-sm font-semibold">{form.title}</span>
            <span className="mt-1 block text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              {[form.amount_label, form.due_date ? `Due ${fmtDue(form.due_date)}` : ""].filter(Boolean).join(" · ") || "Team form"}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
