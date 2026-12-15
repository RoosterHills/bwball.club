import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
  UserRound,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { captureCard, downloadCanvas, exportPrintSheet } from "@/lib/cardExport";
import { deleteTradingCardRecord } from "@/lib/deleteTradingCard";
import FlipCard from "./FlipCard";
import CardFront from "./CardFront";
import CardBack from "./CardBack";
import CardShareDialog from "./CardShareDialog";
import DeleteCardDialog from "./DeleteCardDialog";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex items-center gap-2 border border-white/25 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/80 transition-colors hover:border-accent hover:text-accent disabled:opacity-50";

// Full screen is where a card is actually looked at: one card at a time, flipped
// with a tap, walked through the collection with the arrows, and never a page
// navigation. The profile is one deliberate step away, at the QR's destination.
export default function CardViewer({
  cards = [],
  index = 0,
  onIndexChange,
  open,
  onOpenChange,
  statsFor,
  canDelete = false,
  onDeleted,
}) {
  const card = cards[index] || null;
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const { toast } = useToast();

  useEffect(() => setBack(false), [index, open]);

  const step = (delta) => {
    const next = index + delta;
    if (next < 0 || next >= cards.length) return;
    onIndexChange?.(next);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, cards.length]);

  if (!card) return null;

  const slug = `${String(card.player_name || "card")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${card.card_type || "card"}`;

  const downloadSide = async (side) => {
    if (busy) return;
    setBusy(true);
    try {
      const target = side === "back" ? backRef.current : frontRef.current;
      downloadCanvas(await captureCard(target, 3), `${slug}${side === "back" ? "-back" : "-front"}.png`);
      toast({
        title: `${side === "back" ? "Back" : "Front"} PNG saved`,
        description: "Full 300-DPI print-ready image saved to your device.",
      });
    } catch {
      toast({ title: "That export didn't work", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const printSheet = async () => {
    if (printing) return;
    setPrinting(true);
    try {
      await exportPrintSheet(frontRef.current, backRef.current, `${slug}-print-sheet.pdf`);
      toast({
        title: "Print sheet ready",
        description: "8.5×11 cardstock PDF saved (Page 1: Fronts, Page 2: Backs).",
      });
    } catch {
      toast({ title: "Print sheet failed", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setPrinting(false);
    }
  };

  const confirmDelete = async () => {
    if (!card || deleting) return;
    setDeleting(true);
    try {
      await deleteTradingCardRecord(card);
      toast({
        title: "Trading card deleted",
        description: `${card.player_name || "Card"} removed from the archive.`,
      });
      setDeleteOpen(false);
      onDeleted?.(card);
    } catch (err) {
      toast({
        title: "Could not delete card",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-none w-screen max-w-none border-0 bg-primary p-0 text-primary-foreground sm:rounded-none sm:p-0 [&>button]:text-primary-foreground">
        <div className="flex h-[100dvh] flex-col">
          <div className="flex items-center justify-between gap-3 px-4 py-3 pr-14">
            <div className="min-w-0">
              <p className="eyebrow text-accent">{back ? "Back of card" : "Front of card"}</p>
              <p className="display truncate text-lg leading-tight">
                {card.player_name || "Player"}
                {cards.length > 1 ? (
                  <span className="num ml-2 text-[11px] tracking-[0.14em] text-primary-foreground/50">
                    {index + 1}/{cards.length}
                  </span>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBack((current) => !current)}
              className={ACTION}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {back ? "Front" : "Flip"}
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={index === 0}
              aria-label="Previous card"
              className={cn(
                "absolute left-1 z-10 p-2 text-primary-foreground/50 transition-colors hover:text-accent sm:left-4",
                index === 0 && "opacity-20"
              )}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div
              style={
                back
                  ? { width: "min(86vw, 760px)", aspectRatio: "7 / 5" }
                  : { height: "min(70vh, 720px)", aspectRatio: "5 / 7" }
              }
              className="max-h-[72vh] max-w-[92vw] transition-all duration-200"
            >
              <FlipCard
                card={card}
                stats={statsFor ? statsFor(card) : []}
                flipped={back}
                onFlippedChange={setBack}
                uprightBack
                className="h-full"
              />
            </div>

            <button
              type="button"
              onClick={() => step(1)}
              disabled={index === cards.length - 1}
              aria-label="Next card"
              className={cn(
                "absolute right-1 z-10 p-2 text-primary-foreground/50 transition-colors hover:text-accent sm:right-4",
                index === cards.length - 1 && "opacity-20"
              )}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-4">
            <button type="button" onClick={() => setBack((current) => !current)} className={ACTION}>
              <RotateCcw className="h-3.5 w-3.5" />
              Flip {back ? "to Front" : "to Back"}
            </button>
            <button type="button" onClick={() => downloadSide("front")} disabled={busy} className={ACTION}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Download Front (PNG)
            </button>
            <button type="button" onClick={() => downloadSide("back")} disabled={busy} className={ACTION}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Download Back (PNG)
            </button>
            <button type="button" onClick={printSheet} disabled={printing} className={ACTION}>
              {printing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
              Print Front &amp; Back Sheet (PDF)
            </button>
            <button type="button" onClick={() => setShareOpen(true)} className={ACTION}>
              <Share2 className="h-3.5 w-3.5" /> Share card
            </button>
            {card.player ? (
              <Link to={`/players/${card.player}`} className={ACTION}>
                <UserRound className="h-3.5 w-3.5" /> Yearbook
              </Link>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className={cn(ACTION, "hover:border-[hsl(var(--destructive))] hover:text-[hsl(var(--destructive))]")}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            ) : null}
          </div>

          <p className="pb-4 text-center text-[10px] uppercase tracking-[0.18em] text-primary-foreground/40">
            Tap the card to turn it over
          </p>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 flex gap-6"
          style={{ left: -12000 }}
        >
          <div ref={frontRef} style={{ width: 750 }}>
            <CardFront card={card} />
          </div>
          <div ref={backRef} style={{ width: 1050 }}>
            <CardBack card={card} stats={statsFor ? statsFor(card) : []} />
          </div>
        </div>

        <CardShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          card={card}
          getNode={() => (back ? backRef.current : frontRef.current)}
        />

        <DeleteCardDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          card={card}
          deleting={deleting}
          onConfirm={confirmDelete}
        />
      </DialogContent>
    </Dialog>
  );
}