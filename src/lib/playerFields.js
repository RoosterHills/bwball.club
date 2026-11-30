import { splitLines } from "./legacy";

export const ownerEmails = (player) =>
  String(player?.owner_emails || "")
    .toLowerCase()
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

export const isPlayerOwner = (player, email) => {
  const value = String(email || "").toLowerCase();
  return Boolean(value) && ownerEmails(player).includes(value);
};

const SIDES = [
  { value: "", label: "\u2014" },
  { value: "R", label: "Right" },
  { value: "L", label: "Left" },
];

// Everything an approved owner may edit. The keys match the allowlist in the
// updatePlayerProfile function \u2014 statistics are never in this list.
export const RECRUITING_FIELDS = [
  { key: "school", label: "School" },
  { key: "graduation_year", label: "Graduation year", clubManaged: true },
  { key: "height", label: "Height", placeholder: "6'1\"" },
  { key: "weight", label: "Weight", placeholder: "175" },
  { key: "bats", label: "Bats", type: "select", options: [...SIDES, { value: "S", label: "Switch" }] },
  { key: "throws", label: "Throws", type: "select", options: SIDES },
  { key: "primary_position", label: "Primary position", placeholder: "SS" },
  { key: "secondary_position", label: "Secondary position", placeholder: "RHP" },
  { key: "recruiting_email", label: "Contact email", placeholder: "family@email.com" },
  { key: "coach_contact", label: "Coach contact", placeholder: "Coach name \u00b7 email" },
];

export const RECRUITING_TEXT = [
  { key: "bio", label: "Biography", hint: "How the athlete plays, what they are known for." },
  { key: "achievements", label: "Achievements", clubManaged: true },
  { key: "awards", label: "Awards", clubManaged: true },
  { key: "academic_honors", label: "Academic honors" },
  { key: "future_goals", label: "Future goals" },
];

// "Label | https://..." or a bare URL, one per line.
export function linkList(text) {
  return splitLines(text)
    .map((line) => {
      const parts = line.split("|").map((value) => value.trim());
      const url = (parts.length > 1 ? parts.slice(1).join("|") : parts[0]).trim();
      const label =
        parts.length > 1
          ? parts[0]
          : url.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
      return { label, url };
    })
    .filter((link) => /^https?:\/\//i.test(link.url));
}

export const hasRecruitingContent = (player) =>
  [...RECRUITING_FIELDS, ...RECRUITING_TEXT, { key: "video_links" }, { key: "social_links" }].some(
    (field) => String(player?.[field.key] || "").trim()
  );

export const SIDE_LABEL = { R: "Right", L: "Left", S: "Switch" };