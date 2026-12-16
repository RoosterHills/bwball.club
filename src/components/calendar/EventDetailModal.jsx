import { useState } from "react";
import {
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
  Ban,
  RotateCcw,
  Video,
  Loader2,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  CANCELLED_BADGE,
  downloadEventIcs,
  eventEnd,
  eventStart,
  eventTypeColor,
  eventTypeLabel,
  googleCalendarUrl,
  googleMapsUrl,
  isEventCancelled,
  outlookCalendarUrl,
  parseMeta,
} from "@/lib/calendarUtils";
import {
  cancelCalendarEvent,
  deleteCalendarEvent,
  deleteConfirmCopy,
  restoreCalendarEvent,
} from "@/lib/eventLifecycle";

const formatRange = (startIso, endIso) => {
  const s = new Date(startIso);
  if (Number.isNaN(s.getTime())) return startIso || "";
  const dateStr = s.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const startTime = s.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const e = endIso ? new Date(endIso) : null;
  const endTime =
    e && !Number.isNaN(e.getTime())
      ? e.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      : "";
  return endTime ? `${dateStr} · ${startTime} – ${endTime}` : `${dateStr} · ${startTime}`;
};

export default function EventDetailModal({
  event,
  open,
  onOpenChange,
  teamName,
  canEdit,
  canManage = false,
  onEdit,
  onChanged,
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const hasEvent = Boolean(event && typeof event === "object");
  const typeLabel = hasEvent ? eventTypeLabel(event) : "";
  const meta = hasEvent ? parseMeta(event.metadata) : {};
  const startIso = hasEvent ? eventStart(event) : "";
  const endIso = hasEvent ? eventEnd(event) : "";
  const notes = hasEvent ? event.notes || event.description || "" : "";
  const mapsHref = hasEvent ? googleMapsUrl(event.location) : "";
  const cancelled = hasEvent ? isEventCancelled(event) : false;
  const staff = Boolean(canEdit || canManage);

  const run = async (key, fn, successTitle) => {
    setBusy(key);
    try {
      const next = await fn();
      toast({ title: successTitle });
      onChanged?.(next === true ? null : next);
      if (key === "delete") onOpenChange(false);
    } catch (err) {
      toast({
        title: "That didn't work",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy("");
      setConfirmDelete(false);
    }
  };

  if (!hasEvent) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-block border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]",
                  eventTypeColor(typeLabel)
                )}
              >
                {typeLabel}
              </span>
              {cancelled ? <span className={CANCELLED_BADGE}>Cancelled</span> : null}
              {teamName ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {teamName}
                </span>
              ) : (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Program-wide
                </span>
              )}
              {meta.season ? (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  · {meta.season}
                </span>
              ) : null}
            </div>
            <DialogTitle
              className={cn(
                "font-display pt-1 text-2xl leading-tight",
                cancelled && "text-muted-foreground line-through decoration-[hsl(var(--destructive)/0.55)]"
              )}
            >
              {event?.title}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-2 space-y-4 text-sm">
            <div className="flex items-start gap-2.5 text-foreground/85">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>{formatRange(startIso, endIso)}</span>
            </div>

            {event.location ? (
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground underline decoration-accent/50 underline-offset-4 hover:text-accent"
                >
                  {event.location}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : null}

            {event.meeting_url && !cancelled ? (
              <div className="pt-1">
                <a
                  href={event.meeting_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(BTN.accent, "inline-flex w-full items-center justify-center gap-2")}
                >
                  <Video className="h-4 w-4" />
                  Join Google Meet
                </a>
              </div>
            ) : null}

            {notes ? (
              <div className="border-t border-border pt-3">
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{notes}</p>
              </div>
            ) : null}

            <div className="border-t border-border pt-3">
              <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <CalendarPlus className="h-3.5 w-3.5 text-accent" />
                Add this event to your calendar
              </p>
              <div className="grid grid-cols-3 gap-2">
                <a
                  href={googleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(BTN.ghost, "justify-center px-2 py-2 text-[10px]")}
                >
                  Add to Google
                </a>
                <button
                  type="button"
                  onClick={() => downloadEventIcs(event)}
                  className={cn(BTN.ghost, "justify-center px-2 py-2 text-[10px]")}
                >
                  Add to Apple (.ics)
                </button>
                <a
                  href={outlookCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(BTN.ghost, "justify-center px-2 py-2 text-[10px]")}
                >
                  Add to Outlook
                </a>
              </div>
            </div>

            {staff ? (
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
                {canManage ? (
                  cancelled ? (
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() =>
                        run(
                          "restore",
                          () => restoreCalendarEvent(event, { teamLabel: teamName }),
                          "Event restored"
                        )
                      }
                      className={cn(BTN.ghost, "px-3 py-2 text-[10px]")}
                    >
                      {busy === "restore" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      Restore
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() =>
                        run(
                          "cancel",
                          () => cancelCalendarEvent(event, { teamLabel: teamName }),
                          "Event cancelled"
                        )
                      }
                      className={cn(BTN.ghost, "px-3 py-2 text-[10px] text-[hsl(var(--destructive))]")}
                    >
                      {busy === "cancel" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Ban className="h-3.5 w-3.5" />
                      )}
                      Cancel event
                    </button>
                  )
                ) : null}
                {canManage ? (
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirmDelete(true)}
                    className={cn(BTN.ghost, "px-3 py-2 text-[10px] text-[hsl(var(--destructive))]")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : null}
                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onEdit?.(event);
                    }}
                    className={cn(BTN.primary, "px-3 py-2 text-[10px]")}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit event
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this event?</AlertDialogTitle>
            <AlertDialogDescription>{deleteConfirmCopy(event, teamName)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy === "delete"}>Keep event</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy === "delete"}
              className="bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))] hover:opacity-90"
              onClick={(e) => {
                e.preventDefault();
                run(
                  "delete",
                  () => deleteCalendarEvent(event, { teamLabel: teamName }),
                  "Event deleted"
                );
              }}
            >
              {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
