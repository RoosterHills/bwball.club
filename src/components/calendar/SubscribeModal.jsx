import { useState } from "react";
import { Calendar, Check, Copy, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { icsFeedHttpUrl, icsFeedWebcalUrl } from "@/lib/calendarUtils";

export default function SubscribeModal({
  open,
  onOpenChange,
  subscriptions = [],
  isAdmin = false,
  onReload,
}) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState("");
  const [seeding, setSeeding] = useState(false);

  const publicFeeds = subscriptions.filter((s) => s.is_active !== false && !s.user_email);

  const copyWebcal = async (sub) => {
    try {
      await navigator.clipboard.writeText(icsFeedWebcalUrl(sub.feed_token));
      setCopiedId(sub.id);
      toast({ title: "Calendar link copied", description: "Paste into Apple, Google, or Outlook Calendar." });
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      toast({ title: "Could not copy link", variant: "destructive" });
    }
  };

  const seedFeeds = async () => {
    setSeeding(true);
    try {
      const res = await base44.functions.invoke("seedCalendarWorkspace", {});
      toast({
        title: "Calendar workspace initialized",
        description: `Created ${res.data?.tenants_created ?? 0} tenant(s) and ${res.data?.feeds_created ?? 0} feed(s).`,
      });
      onReload?.();
    } catch {
      toast({ title: "Could not seed feeds", description: "Make sure backend functions are deployed.", variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Subscribe to Calendar</DialogTitle>
          <DialogDescription>
            Subscribe once and your phone or computer calendar will automatically stay updated whenever practices, games, or times change.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3">
          {publicFeeds.length ? (
            publicFeeds.map((sub) => {
              const webcal = icsFeedWebcalUrl(sub.feed_token);
              const httpUrl = icsFeedHttpUrl(sub.feed_token);
              const googleAdd = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`;
              const isCopied = copiedId === sub.id;

              return (
                <div key={sub.id} className="border border-border bg-card p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold">
                        <Calendar className="h-4 w-4 shrink-0 text-accent" />
                        <span className="truncate">{sub.label}</span>
                      </p>
                      <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{webcal}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyWebcal(sub)}
                      className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                    >
                      {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {isCopied ? "Copied" : "Copy webcal://"}
                    </button>
                    <a href={webcal} className={cn(BTN.primary, "px-2.5 py-1.5 text-[10px]")}>
                      Apple / Outlook
                    </a>
                    <a
                      href={googleAdd}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                    >
                      Google Calendar <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={httpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(BTN.ghost, "px-2.5 py-1.5 text-[10px]")}
                    >
                      .ics URL
                    </a>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="border border-border bg-secondary/30 p-5 text-center">
              <p className="text-sm text-muted-foreground">
                No public calendar feeds have been initialized yet.
              </p>
            </div>
          )}

          {isAdmin ? (
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
              <span className="text-[11px] text-muted-foreground">
                Admin: ensure all 5 tenants &amp; team feeds exist
              </span>
              <button
                type="button"
                onClick={seedFeeds}
                disabled={seeding}
                className={cn(BTN.ghost, "px-3 py-1.5 text-[10px]")}
              >
                {seeding ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                Sync Tenants &amp; Feeds
              </button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
