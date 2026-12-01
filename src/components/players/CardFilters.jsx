import { useMemo } from "react";
import { INPUT, LABEL } from "@/lib/styles";
import { cardTypeFor, themeFor } from "@/lib/cardTemplates";
import { collectionOptions } from "@/lib/cardCollection";

export const EMPTY_FILTERS = { season: "", team: "", type: "", theme: "", year: "", badge: "" };

function Field({ label, value, onChange, children }) {
  return (
    <label className="min-w-[130px] flex-1">
      <span className={LABEL}>{label}</span>
      <select value={value} onChange={onChange} className={`${INPUT} py-2 text-[12px]`}>
        {children}
      </select>
    </label>
  );
}

export default function CardFilters({ cards = [], value = EMPTY_FILTERS, onChange }) {
  const options = useMemo(() => collectionOptions(cards), [cards]);
  const active = Object.values(value).some(Boolean);
  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value });

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Season" value={value.season} onChange={set("season")}>
        <option value="">Every season</option>
        {options.seasons.map((season) => (
          <option key={season} value={season}>
            {season}
          </option>
        ))}
      </Field>

      <Field label="Year" value={value.year} onChange={set("year")}>
        <option value="">Every year</option>
        {options.years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </Field>

      <Field label="Team" value={value.team} onChange={set("team")}>
        <option value="">Every team</option>
        {options.teams.map((team) => (
          <option key={team} value={team}>
            {team}
          </option>
        ))}
      </Field>

      <Field label="Card type" value={value.type} onChange={set("type")}>
        <option value="">Every type</option>
        {options.types.map((type) => (
          <option key={type} value={type}>
            {cardTypeFor(type).label}
          </option>
        ))}
      </Field>

      <Field label="Theme" value={value.theme} onChange={set("theme")}>
        <option value="">Every theme</option>
        {options.themes.map((theme) => (
          <option key={theme} value={theme}>
            {themeFor(theme).label}
          </option>
        ))}
      </Field>

      <Field label="Achievement" value={value.badge} onChange={set("badge")}>
        <option value="">Every badge</option>
        {options.badges.map((badge) => (
          <option key={badge} value={badge}>
            {badge}
          </option>
        ))}
      </Field>

      {active ? (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/60 transition-colors hover:text-accent"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}