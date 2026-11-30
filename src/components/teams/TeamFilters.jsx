import { INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const Select = ({ label, value, options, onChange, allLabel }) => (
  <label className="block">
    <span className="eyebrow mb-1.5 block text-muted-foreground">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(INPUT, "py-2")}
      aria-label={label}
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export default function TeamFilters({ filters, options, onChange, onClear, active }) {
  const set = (key) => (value) => onChange({ ...filters, [key]: value });

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Select
        label="Program"
        value={filters.program}
        options={options.programs}
        onChange={set("program")}
        allLabel="All programs"
      />
      <Select
        label="Season"
        value={filters.season}
        options={options.seasons}
        onChange={set("season")}
        allLabel="All seasons"
      />
      <Select
        label="Age group"
        value={filters.ageGroup}
        options={options.ageGroups}
        onChange={set("ageGroup")}
        allLabel="All age groups"
      />
      <Select
        label="Year"
        value={filters.year}
        options={options.years}
        onChange={set("year")}
        allLabel="All years"
      />
      <div className="flex items-end">
        <button
          type="button"
          onClick={onClear}
          disabled={!active}
          className="w-full border border-border bg-card px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/70 transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}