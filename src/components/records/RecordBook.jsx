import { Link } from "react-router-dom";
import { CARD } from "@/lib/styles";

const isRecordId = (id) => Boolean(id) && !/\s/.test(String(id));

export default function RecordBook({ record }) {
  return (
    <div className={CARD}>
      <div className="flex items-baseline justify-between gap-3 border-b border-border/70 px-4 py-2.5">
        <h3 className="display text-base leading-none">{record.label}</h3>
        <span className="eyebrow text-muted-foreground/70">
          {record.lowerIsBetter ? "Lowest season" : "Best season"}
        </span>
      </div>
      <ul className="divide-y divide-border/50">
        {record.rows.map((row, index) => (
          <li key={`${row.player}-${row.season}-${index}`} className="flex items-start gap-3 px-4 py-2">
            <span className="num w-4 pt-0.5 text-[10px] text-muted-foreground/70">{index + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium">
                {isRecordId(row.player) ? (
                  <Link to={`/players/${row.player}`} className="hover:text-accent">
                    {row.name}
                  </Link>
                ) : (
                  row.name
                )}
              </span>
              <span className="eyebrow block text-[9px] text-muted-foreground/60">
                {[row.season, row.team].filter(Boolean).join(" · ") || "Season on record"}
              </span>
            </span>
            <span className="num shrink-0 text-xs font-semibold">{row.formatted}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}