import { CalendarPlus, Clock, ExternalLink, MapPin, Pencil, Video } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  downloadEventIcs,
  eventEnd,
  eventStart,
  eventTypeColor,
  eventTypeLabel,
  googleCalendarUrl,
  googleMapsUrl,
  outlookCalendarUrl,
  parseMeta,
} from "@/lib/calendarUtils";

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
  onEdit,
}) {
  if (!event) return null;

  const typeLabel = eventTypeLabel(event);
  const meta = parseMeta(event.metadata);
  const startIso = eventStart(event);
  const endIso = eventEnd(event);
  const notes = event.notes || event.description || "";
  const mapsHref = googleMapsUrl(event.location);

  return (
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
          <DialogTitle className="font-display pt-1 text-2xl leading-tight">{event.title}</DialogTitle>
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

          {event.meeting_url ? (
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

          {canEdit ? (
            <div className="flex justify-end border-t border-border pt-3">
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
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
