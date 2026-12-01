import { useRef, useState } from "react";
import { Download, Loader2, Printer, RotateCcw, Share2, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { captureCard, downloadCanvas, fileFromCanvas } from "@/lib/cardExport";
import CardFront from "./CardFront";
import CardBack from "./CardBack";
import { cn } from "@/lib/utils";

const ACTIONS = [
  { key: "download", label: "Download", icon: Download },
  { key: "print", label: "Print", icon: Printer },
  { key: "share", label: "Share", icon: Share2 },
];

// One card in a collection: the front, the back, and the three ways a family
// actually uses a card. Nothing is stored twice, every export comes from the
// live render.
export default function CardTile({ card, canDelete = false, onDelete }) {
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState("");
  const nodeRef = useRef(null);
  const { toast } = useToast();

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

  const share = () =>
    run("share", async () => {
      const canvas = await captureCard(nodeRef.current, 2);
      const file = await fileFromCanvas(canvas, `${slug}.png`);
      if (file && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: card.player_name || "BW Ball Club card" });
          return;
        } catch {
          // the share sheet was dismissed
        }
      }
      downloadCanvas(canvas, `${slug}.png`);
      toast({ title: "Card saved", description: "Sharing isn't available here, so the image was downloaded." });
    });

  const handlers = { download, print, share };

  return (
    <div className="group">
      <div ref={nodeRef}>
        {back ? <CardBack card={card} /> : <CardFront card={card} />}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => setBack((current) => !current)}
          className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/60 transition-colors hover:text-accent"
        >
          <RotateCcw className="h-3 w-3" /> {back ? "Front" : "Back"}
        </button>
        <div className="flex items-center gap-0.5">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.key}
                type="button"
                onClick={handlers[action.key]}
                disabled={Boolean(busy)}
                aria-label={action.label}
                title={action.label}
                className="p-1.5 text-foreground/55 transition-colors hover:text-accent disabled:opacity-50"
              >
                {busy === action.key ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
              </button>
            );
          })}
          {canDelete ? (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete card"
              className={cn("p-1.5 text-foreground/55 transition-colors hover:text-destructive")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}