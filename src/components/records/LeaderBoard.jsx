import { Link } from "react-router-dom";
import StatTip from "@/components/stats/StatTip";
import { getFriendlyStatLabel } from "@/lib/stats";
import { CARD } from "@/lib/styles";

const isRecordId = (id) => Boolean(id) && !/\s/.test(String(id));

export default function LeaderBoard({ board, note }) {
  const title = board.key
    ? getFriendlyStatLabel(board.key, board.category)
    : board.label;
  return (
    <div className={CARD}>
      <div className="flex items-baseline justify-between gap-3 border-b border-border/70 px-4 py-2.5">
        <h3 className="text-sm font-semibold leading-snug tracking-normal">
          {board.key ? (
            <StatTip
              statKey={board.key}
              category={board.category}
              mode="friendly"
              className="text-sm font-semibold leading-snug normal-case tracking-normal"
            >
              {title}
            </StatTip>
          ) : (
            title
          )}
        </h3>
        <span className="eyebrow text-muted-foreground/70">
          {board.lowerIsBetter ? "Lower is better" : note || "All-time"}
        </span>
      </div>
      <table className="w-full text-left text-xs">
        <tbody>
          {board.entries.map((entry, index) => (
            <tr key={`${entry.player}-${index}`} className="border-b border-border/50 last:border-0">
              <td className="num w-8 px-3 py-1.5 text-[10px] text-muted-foreground/70">
                {index + 1}
              </td>
              <td className="px-1 py-1.5 font-medium">
                {isRecordId(entry.player) ? (
                  <Link to={`/players/${entry.player}`} className="hover:text-accent">
                    {entry.name}
                  </Link>
                ) : (
                  entry.name
                )}
              </td>
              <td className="num px-3 py-1.5 text-right font-semibold">{entry.formatted}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}