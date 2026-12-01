import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Facebook,
  Instagram,
  Loader2,
  Share2,
  Twitter,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { captureCard, downloadCanvas, fileFromCanvas } from "@/lib/cardExport";
import {
  canShareFile,
  cardLink,
  cardShareText,
  cardSlug,
  facebookShareUrl,
  openExternal,
  xShareUrl,
} from "@/lib/cardShare";

const ROW =
  "flex w-full items-center gap-3 border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-accent disabled:opacity-60";

const ICON_BOX =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-secondary text-foreground/70";

const TITLE = "block text-sm font-semibold leading-tight";
const HINT = "mt-0.5 block text-[11px] leading-snug text-muted-foreground";

// Posting a card is a phone gesture for most families: hand the PNG to the share
// sheet and Instagram, Messages or any installed app takes it from there. On a
// computer there is no such hand-off, so the card is saved and Instagram opens.
export default function CardShareDialog({ open, onOpenChange, card, getNode }) {
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const slug = cardSlug(card);
  const link = cardLink(card);
  const text = cardShareText(card);

  const grab = async () => {
    const canvas = await captureCard(getNode?.(), 3);
    return { canvas, file: await fileFromCanvas(canvas, `${slug}.png`) };
  };

  const run = async (kind, task) => {
    if (busy) return;
    setBusy(kind);
    try {
      await task();
    } catch {
      toast({
        title: "That share didn't work",
        description: "Try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setBusy("");
    }
  };

  const instagram = () =>
    run("instagram", async () => {
      const shot = await grab();
      if (canShareFile(shot.file)) {
        try {
          await navigator.share({ files: [shot.file], text });
          return;
        } catch {
          return;
        }
      }
      downloadCanvas(shot.canvas, `${slug}.png`);
      openExternal("https://www.instagram.com/");
      toast({
        title: "Card saved",
        description: "The image is on your device — add it to your Instagram post.",
      });
    });

  const moreApps = () =>
    run("more", async () => {
      const shot = await grab();
      if (canShareFile(shot.file)) {
        try {
          await navigator.share({ files: [shot.file], title: text, url: link });
          return;
        } catch {
          return;
        }
      }
      downloadCanvas(shot.canvas, `${slug}.png`);
      toast({
        title: "Card saved",
        description: "This browser can't open a share sheet, so the image was downloaded.",
      });
    });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Couldn't copy the link", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 rounded-none border-border p-0">
        <div className="border-b border-border py-4 pl-5 pr-12">
          <DialogHeader>
            <DialogTitle className="display text-lg tracking-tight">Post this card</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {card?.player_name ? `${card.player_name}'s card` : "This card"} goes out as an image.
              A phone hands it straight to Instagram or any app you use.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-2 p-5">
          <button
            type="button"
            onClick={instagram}
            disabled={Boolean(busy)}
            className={ROW}
          >
            <span className={ICON_BOX}>
              <Instagram className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={TITLE}>Instagram</span>
              <span className={HINT}>Post the card image</span>
            </span>
            {busy === "instagram" ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            )}
          </button>

          <button
            type="button"
            onClick={moreApps}
            disabled={Boolean(busy)}
            className={ROW}
          >
            <span className={ICON_BOX}>
              <Share2 className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={TITLE}>Share the image</span>
              <span className={HINT}>Any app on this device</span>
            </span>
            {busy === "more" ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : (
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            )}
          </button>

          <button
            type="button"
            onClick={() => openExternal(facebookShareUrl(link))}
            className={ROW}
          >
            <span className={ICON_BOX}>
              <Facebook className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={TITLE}>Facebook</span>
              <span className={HINT}>Share a link to the profile</span>
            </span>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground/60" />
          </button>

          <button
            type="button"
            onClick={() => openExternal(xShareUrl(text, link))}
            className={ROW}
          >
            <span className={ICON_BOX}>
              <Twitter className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className={TITLE}>X</span>
              <span className={HINT}>Share a link to the profile</span>
            </span>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground/60" />
          </button>

          <button type="button" onClick={copyLink} className={ROW}>
            <span className={ICON_BOX}>
              {copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={TITLE}>{copied ? "Link copied" : "Copy link"}</span>
              <span className={HINT}>Paste it anywhere</span>
            </span>
          </button>
        </div>

        <p className="border-t border-border px-5 py-3 text-[11px] leading-relaxed text-muted-foreground">
          Facebook and X can't take an image from a browser, so those share a link to the athlete's
          page. On a computer, Instagram opens after the card is saved to your device.
        </p>
      </DialogContent>
    </Dialog>
  );
}