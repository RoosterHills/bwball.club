import { useMemo } from "react";
import { EMPTY_SCOPE, isScoped, scopeOptions } from "@/lib/statScope";
import { INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const FIELDS = [
  { key: "program", label: "Program", empty: "All programs" },
  { key: "level", label: "Level", empty: "All levels" },
  { key: "season", label: "Season", empty: "All seasons" },
  { key: "team", label: "Team", empty: "All teams" },
];

// Shared drill-down control. It reads its choices from the rows it is given, so
// a viewer can only ever pick a level, season or team that really exists.
export default function StatScopeBar({
  stats = [],
  scope = EMPTY_SCOPE,
  onChange,
  sportName,
  teamName,
  fields = FIELDS.map((field) => field.key),
  note,
  className,
}) {
  const options = useMemo(
    () => scopeOptions(stats, sportName, teamName),
    [stats, teamName]
  );

  const valuesFor = (key) => {
    if (key === "team") {
      const list = [...options.teams];
      if (scope.team && !list.some((team) => team.value === scope.team)) {
        list.push({ value: scope.team, label: scope.team });
      }
      return list;
    }
    const list = [...(options[`${key}s`] || [])];
    if (scope[key] && !list.includes(scope[key])) list.push(scope[key]);
    return list;
  };

  const shown = FIELDS.filter((field) => fields.includes(field.key));
  const active = isScoped(scope);

  return (
    <div className={cn("border border-border bg-card px-4 py-3", className)}>
      <div className="flex flex-wrap items-end gap-3">
        {shown.map((field) => {
          const values = valuesFor(field.key);
          if (!values.length && !scope[field.key]) return null;
          return (
            <label key={field.key} className="min-w-[9rem] flex-1">
              <span className={cn(LABEL, "text-[9px]")}>{field.label}</span>
              <select
                value={scope[field.key] || ""}
                onChange={(event) => onChange({ ...scope, [field.key]: event.target.value })}
                className={cn(INPUT, "py-1.5 text-xs")}
              >
                <option value="">{field.empty}</option>
                {values.map((option) =>
                  typeof option === "string" ? (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ) : (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  )
                )}
              </select>
            </label>
          );
        })}

        <button
          type="button"
          onClick={() => onChange({ ...EMPTY_SCOPE })}
          disabled={!active}
          className={cn(
            "mb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
            active
              ? "text-accent hover:underline"
              : "cursor-default text-muted-foreground/40"
          )}
        >
          {note || "All statistics"}
        </button>
      </div>
    </div>
  );
}