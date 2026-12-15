import { useRef, useState } from "react";
import {
  Download,
  Loader2,
  Maximize2,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { captureCard, downloadCanvas } from "@/lib/cardExport";
import { deleteTradingCardRecord } from "@/lib/deleteTradingCard";
import CardFront from "./CardFront";
import CardBack from "./CardBack";
import FlipCard from "./FlipCard";
import CardShareDialog from "./CardShareDialog";
import DeleteCardDialog from "./DeleteCardDialog";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex items-center gap-1 border border-border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-foreground/70 transition-colors hover:border-accent hover:text-accent disabled:opacity-50";

const ICON = "p-1.5 text-foreground/55 transition-colors hover:text-accent disabled:opacity-50";

// One card on the shelf. It turns over in place like a real card; the export always
// comes from a clean, un-rotated render of whichever side is showing, so a saved
// image never carries the flip transform.
export default function CardTile({ card, stats = [], canDelete = false, onDeleted, onNode, onOpen }) {
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const nodeRef = useRef(null);
  const { toast } = useToast();

  const attach = (node) => {
    nodeRef.current = node;
    onNode?.(card.id, node);
  };

  const slug = `${String(card.player_name || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${card.card_type || "card"}`;

  const run = async (kind, task) => {
    if (busy) return;
    setBusy(kind);
    try {
      await task();
    } catch {
      toast({ title: "That export didn't work", description: "Try again in a moment.", variant: "destructive" });
    } finally {
      setBusy("");
    }
  };

  const download = () =>
    run("download", async () => {
      downloadCanvas(await captureCard(nodeRef.current, 3), `${slug}${back ? "-back" : ""}.png`);
      toast({ title: "Card saved", description: "The image is on your device, ready to post or print." });
    });

  const print = () =>
    run("print", async () => {
      const win = window.open("", "_blank");
      if (!win) throw new Error("Popup blocked");
      const canvas = await captureCard(nodeRef.current, 4);
      win.document.write(
        `<html><head><title>${slug}</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh"><img src="${canvas.toDataURL(
          "image/png"
        )}" style="width:4in" onload="window.focus();window.print();" /></body></html>`
      );
      win.document.close();
    });

  const confirmDelete = async () => {
    if (deleting) return;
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
    <div className="group relative">
      <FlipCard
        card={card}
        stats={stats}
        flipped={back}
        onFlippedChange={setBack}
        onOpen={onOpen}
      />

      {/* The clean render every export and share is taken from. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0"
        style={{ left: -10000, width: 360 }}
      >
        <div ref={attach}>{back ? <CardBack card={card} stats={stats} /> : <CardFront card={card} />}</div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={download} disabled={Boolean(busy)} className={ACTION}>
          {busy === "download" ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Download className="h-3 w-3" />
          )}
          Download
        </button>
        <button type="button" onClick={() => setShareOpen(true)} className={ACTION}>
          <Share2 className="h-3 w-3" />
          Share
        </button>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label="Open full screen"
            title="Open full screen"
            className={ICON}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={print}
          disabled={Boolean(busy)}
          aria-label="Print card"
          title="Print card"
          className={ICON}
        >
          {busy === "print" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setBack((current) => !current)}
          className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/60 transition-colors hover:text-accent"
        >
          <RotateCcw className="h-3 w-3" /> {back ? "Front" : "Back"}
        </button>
        {canDelete ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setDeleteOpen(true);
            }}
            aria-label="Remove card from archive"
            title="Remove from archive (coach / admin)"
            className={cn(ICON, "hover:text-destructive")}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <CardShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        card={card}
        getNode={() => nodeRef.current}
      />

      <DeleteCardDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        card={card}
        deleting={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
