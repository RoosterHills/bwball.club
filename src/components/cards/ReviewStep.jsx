import { Download, Loader2, Printer, RotateCcw, Share2, Sparkles } from "lucide-react";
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
  onPrintSheet,
  printing,
  previewBack,
  onTogglePreview,
  onShare,
}) {
  return (
    <div className="space-y-5">
      {generated ? (
        <div className="border border-accent/40 bg-gradient-to-br from-accent/15 via-secondary/40 to-background px-4 py-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Saved to player yearbook
          </p>
          <p className="display mt-2 text-2xl leading-tight">
            {generated.player_name || "This card"} is pressed &amp; share-ready
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Official Big Walnut collector card — share to GameChanger or iMessage, or print for the
            locker.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {onShare ? (
              <button type="button" onClick={onShare} className={BTN.accent}>
                <Share2 className="h-3.5 w-3.5" />
                Share card
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onDownload("front", 3)}
              className={BTN.ghost}
            >
              <Download className="h-3.5 w-3.5" />
              Download front
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Previewing: {previewBack ? "Back" : "Front"}
        </span>
        <button
          type="button"
          onClick={onTogglePreview}
          className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
        >
          <RotateCcw className="h-3 w-3" />
          Flip Front / Back
        </button>
      </div>

      {!generated ? (
        <button type="button" onClick={onGenerate} disabled={saving} className={cn(BTN.accent, "w-full")}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {saving ? "Pressing the card…" : "Press card & save to yearbook"}
        </button>
      ) : (
        <button type="button" onClick={onGenerate} disabled={saving} className={cn(BTN.ghost, "w-full")}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Press another copy
        </button>
      )}

      <details className="border border-border bg-secondary/30 open:pb-3">
        <summary className="cursor-pointer list-none px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground marker:content-none [&::-webkit-details-marker]:hidden">
          Optional coach review
        </summary>
        <div className="space-y-3 border-t border-border px-3 pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className={LABEL}>How does it hold up?</p>
            <button
              type="button"
              onClick={onReview}
              disabled={reviewing}
              className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
            >
              {reviewing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              {review ? "Review again" : "Run review"}
            </button>
          </div>
          {review ? (
            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className={cn("num text-3xl font-semibold", tone(review.overall))}>
                  {review.overall}
                </span>
                <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  overall
                </span>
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
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Optional tip check on photo, numbers, and layout — the pride is already in the preview.
            </p>
          )}
        </div>
      </details>

      <div className="border-t border-border pt-4">
        <p className={LABEL}>Print-ready (300 DPI)</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onDownload("front", 3)}
            className={cn(BTN.ghost, "px-2.5 py-2 text-[10px]")}
          >
            <Download className="h-3 w-3" /> Front PNG
          </button>
          <button
            type="button"
            onClick={() => onDownload("back", 3)}
            className={cn(BTN.ghost, "px-2.5 py-2 text-[10px]")}
          >
            <Download className="h-3 w-3" /> Back PNG
          </button>
          <button
            type="button"
            onClick={onPrintSheet}
            disabled={printing}
            className={cn(BTN.primary, "px-2.5 py-2 text-[10px] sm:col-span-2")}
          >
            {printing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Printer className="h-3 w-3" />}
            Print sheet (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}
