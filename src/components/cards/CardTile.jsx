import { useRef, useState } from "react";
import { Download, Loader2, Printer, RotateCcw, Share2, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { captureCard, downloadCanvas } from "@/lib/cardExport";
import CardFront from "./CardFront";
import CardBack from "./CardBack";
import CardShareDialog from "./CardShareDialog";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex items-center gap-1 border border-border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-foreground/70 transition-colors hover:border-accent hover:text-accent disabled:opacity-50";

const ICON = "p-1.5 text-foreground/55 transition-colors hover:text-accent disabled:opacity-50";

// One card in a collection: the front, the back, and the three ways a family
// actually uses a card. Nothing is stored twice, every export comes from the
// live render.
export default function CardTile({ card, canDelete = false, onDelete, onNode }) {
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const nodeRef = useRef(null);
  const { toast } = useToast();

  // The collection export captures every card straight off the shelf, so each
  // tile hands its node to whoever is saving the set.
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
      downloadCanvas(await captureCard(nodeRef.current, 3), `${slug}.png`);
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

  // Sharing opens the social sheet: Instagram, the device share sheet, Facebook,
  // X and a copyable link, all driven from this card's live render.

  return (
    <div className="group">
      <div ref={attach}>
        {back ? <CardBack card={card} /> : <CardFront card={card} />}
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
          Post
        </button>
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
            onClick={onDelete}
            aria-label="Delete card"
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
    </div>
  );
}