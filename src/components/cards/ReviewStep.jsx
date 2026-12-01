import { Download, Loader2, Sparkles } from "lucide-react";
import { BTN, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const SCORES = [
  ["Photo quality", "photo"],
  ["Stat selection", "stats"],
  ["Readability", "readability"],
  ["Recruiting readiness", "recruiting"],
];

const tone = (score) => (score >= 80 ? "text-emerald-600" : score >= 60 ? "text-accent" : "text-destructive");

export default function ReviewStep({
  review,
  reviewing,
  onReview,
  onGenerate,
  saving,
  generated,
  onDownload,
}) {
  return (
    <div className="space-y-5">
      <div className="border border-border bg-secondary/40 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className={LABEL}>Coach's card review</p>
          <button type="button" onClick={onReview} disabled={reviewing} className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}>
            {reviewing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            {review ? "Review again" : "Review this card"}
          </button>
        </div>

        {review ? (
          <div className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className={cn("num text-3xl font-semibold", tone(review.overall))}>{review.overall}</span>
              <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">overall</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SCORES.map(([label, key]) => (
                <div key={key}>
                  <p className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    {label}
                    <span className={cn("num", tone(review[key]))}>{review[key]}</span>
                  </p>
                  <span className="mt-1 block h-1 w-full bg-border">
                    <span
                      className="block h-1 bg-accent"
                      style={{ width: `${Math.max(0, Math.min(100, Number(review[key]) || 0))}%` }}
                    />
                  </span>
                </div>
              ))}
            </div>
            {review.verdict ? <p className="text-[13px] font-medium">{review.verdict}</p> : null}
            {Array.isArray(review.notes) && review.notes.length ? (
              <ul className="space-y-1 text-[12px] leading-relaxed text-muted-foreground">
                {review.notes.map((note, index) => (
                  <li key={index}>· {note}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {reviewing
              ? "The coach is reading your card."
              : "Run the review to see how the photo, the numbers and the layout hold up before you generate."}
          </p>
        )}
      </div>

      <button type="button" onClick={onGenerate} disabled={saving} className={cn(BTN.accent, "w-full")}>
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        {saving ? "Generating card" : generated ? "Generate another copy" : "Generate the card"}
      </button>

      {generated ? (
        <div className="border border-border p-3">
          <p className={LABEL}>Downloads</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Front PNG", "front", 3],
              ["Back PNG", "back", 3],
              ["Print quality", "print", 4],
              ["Mobile share", "share", 1],
            ].map(([label, kind, scale]) => (
              <button
                key={kind}
                type="button"
                onClick={() => onDownload(kind, scale)}
                className={cn(BTN.ghost, "px-2.5 py-2 text-[10px]")}
              >
                <Download className="h-3 w-3" /> {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Saved to {generated.player_name}'s card history. Family and coaches can open it again any time.
          </p>
        </div>
      ) : null}
    </div>
  );
}