import { mappingOptions } from "@/lib/importers";
import { INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function MappingStep({ headers, rows, mapping, sportSlug, onChange, onBack, onPreview }) {
  const options = mappingOptions(sportSlug);
  const hasPlayer = Object.values(mapping).includes("player");

  return (
    <div className="border border-border bg-card p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="display text-xl">Map the fields</h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
            Every column is translated into club statistics before anything is saved. Columns left as
            “Don't import” are ignored.
          </p>
        </div>
        <button type="button" onClick={onBack} className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent">
          Back
        </button>
      </div>

      {hasPlayer ? null : (
        <p className="mt-4 border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          Choose the column that holds the player's name. Without it no row can be matched.
        </p>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className={cn(LABEL, "pb-2")}>Source column</th>
              <th className={cn(LABEL, "pb-2")}>Example</th>
              <th className={cn(LABEL, "pb-2")}>Maps to</th>
            </tr>
          </thead>
          <tbody>
            {headers.map((header) => (
              <tr key={header} className="border-b border-border/60 last:border-0">
                <td className="py-2 pr-3 font-medium">{header}</td>
                <td className="num py-2 pr-3 text-muted-foreground">
                  {String(rows[0]?.[header] ?? "—").slice(0, 24) || "—"}
                </td>
                <td className="py-2">
                  <select
                    value={mapping[header] || "ignore"}
                    onChange={(event) => onChange(header, event.target.value)}
                    className={cn(INPUT, "py-1.5 text-xs")}
                    aria-label={`Map ${header}`}
                  >
                    {options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={onPreview}
        disabled={!hasPlayer}
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-[4px] bg-primary px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        Preview matched players
      </button>
    </div>
  );
}