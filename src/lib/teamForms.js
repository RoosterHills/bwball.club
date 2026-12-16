import { base44 } from "@/api/base44Client";
import { CLUB_TIME_ZONE } from "@/lib/dateTime";

export const FORM_TYPES = [
  { value: "team_dues", label: "Team dues" },
  { value: "event_fee", label: "Tournament or event fee" },
  { value: "uniforms", label: "Uniforms" },
  { value: "general", label: "General" },
];

export const FIELD_TYPES = [
  { value: "text", label: "Short answer" },
  { value: "number", label: "Number" },
  { value: "select", label: "Dropdown" },
  { value: "checkbox", label: "Checkbox" },
  { value: "yes_no", label: "Yes or no" },
  { value: "player_picker", label: "Pick your athlete" },
];

export const blankField = () => ({
  key: `q${Date.now().toString(36)}`,
  label: "",
  field_type: "text",
  required: false,
  options: "",
});

export const blankForm = (teamId = "") => ({
  team_id: teamId,
  title: "",
  description: "",
  form_type: "team_dues",
  status: "draft",
  due_date: "",
  visibility: "team_members",
  fields: [],
  has_dues: false,
  amount_label: "",
  dues_note: "",
  payment_method: "subpar_payment",
  payment_url: "",
  payment_instructions: "",
});

export async function callTeamForms(action, payload = {}) {
  const res = await base44.functions.invoke("teamForms", { action, ...payload });
  const data = res?.data ?? {};
  if (data?.error) throw new Error(data.error);
  return data;
}

export function fmtDue(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 17));
  return date.toLocaleDateString("en-US", {
    timeZone: CLUB_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function parseAnswers(value) {
  if (value && typeof value === "object") return value;
  try {
    const parsed = JSON.parse(String(value || "{}"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function shareUrl(id) {
  if (typeof window === "undefined") return `https://bwball.club/forms/${id}`;
  return `${window.location.origin}/forms/${id}`;
}

export function paymentLabel(status) {
  if (status === "dues_paid") return "Dues paid";
  if (status === "dues_pending") return "Dues pending";
  return "No dues";
}

const csvCell = (value) => {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
};

export function csvFor(form, submissions) {
  const fields = Array.isArray(form?.fields) ? form.fields : [];
  const headers = ["Submitted", "Name", "Email", "Athlete", "Dues", "Family reported", ...fields.map((field) => field.label)];
  const lines = (submissions || []).map((row) => {
    const answers = parseAnswers(row.answers);
    return [
      row.submitted_at,
      row.submitter_name,
      row.submitter_email,
      row.player_name,
      paymentLabel(row.payment_status),
      row.family_reported_paid ? "Yes" : "",
      ...fields.map((field) => answers[field.key] || (field.field_type === "checkbox" ? "" : "")),
    ].map(csvCell).join(",");
  });
  return [headers.map(csvCell).join(","), ...lines].join("\n");
}
