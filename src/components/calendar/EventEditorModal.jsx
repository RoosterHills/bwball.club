import { useEffect, useState } from "react";
import { Loader2, Video } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  EVENT_TYPES,
  VISIBILITY_SCOPES,
  eventEnd,
  eventStart,
  eventTypeLabel,
  legacyTypeFor,
  parseMeta,
} from "@/lib/calendarUtils";

const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function EventEditorModal({
  open,
  onOpenChange,
  event = null,
  teams = [],
  allowProgramScope = true,
  sports = [],
  seasons = [],
  canGenerateMeet = false,
  onSaved,
}) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [generatingMeet, setGeneratingMeet] = useState(false);
  const [form, setForm] = useState({
    title: "",
    event_type: "Practice",
    team_id: "",
    sport: "",
    season: "",
    start_at: "",
    end_at: "",
    timezone: "America/New_York",
    location: "",
    notes: "",
    meeting_url: "",
    visibility_scope: "public",
    auto_meet: false,
  });

  useEffect(() => {
    if (!open) return;
    if (event) {
      const meta = parseMeta(event.metadata);
      setForm({
        title: event.title || "",
        event_type: eventTypeLabel(event),
        team_id: meta.team_id || event.team || "",
        sport: meta.sport || "",
        season: meta.season || "",
        start_at: toLocalInput(eventStart(event)),
        end_at: toLocalInput(eventEnd(event)),
        timezone: event.timezone || "America/New_York",
        location: event.location || "",
        notes: event.notes || event.description || "",
        meeting_url: event.meeting_url || "",
        visibility_scope: event.visibility_scope || "public",
        auto_meet: false,
      });
    } else {
      const now = new Date();
      now.setMinutes(0, 0, 0);
      now.setHours(now.getHours() + 24);
      const end = new Date(now.getTime() + 90 * 60 * 1000);
      setForm({
        title: "",
        event_type: "Practice",
        team_id: "",
        sport: "",
        season: seasons[0]?.name || "",
        start_at: toLocalInput(now.toISOString()),
        end_at: toLocalInput(end.toISOString()),
        timezone: "America/New_York",
        location: "",
        notes: "",
        meeting_url: "",
        visibility_scope: "public",
        auto_meet: false,
      });
    }
  }, [open, event]);

  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));

  const createMeetLink = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setGeneratingMeet(true);
    try {
      const res = await base44.functions.invoke("generateGoogleMeet", {
        tenant_slug: "bwball",
        team_id: form.team_id,
        title: form.title || "BWBall Club Meeting",
      });
      if (res.data?.meeting_url) {
        set({ meeting_url: res.data.meeting_url, auto_meet: false });
        toast({ title: "Google Meet link created", description: res.data.meeting_url });
      } else if (res.data?.error) {
        toast({
          title: "Could not generate Google Meet link",
          description: res.data.error,
          variant: "destructive",
        });
      }
    } catch (err) {
      const detail =
        err?.response?.data?.error ||
        err?.data?.error ||
        err?.message ||
        "Verify Workspace secrets & permissions.";
      toast({
        title: "Could not generate Google Meet link",
        description: detail,
        variant: "destructive",
      });
    } finally {
      setGeneratingMeet(false);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!form.title.trim() || !form.start_at) {
      toast({ title: "Title and start time are required", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      let meetingUrl = form.meeting_url.trim();
      if (form.auto_meet && !meetingUrl && canGenerateMeet) {
        const meetRes = await base44.functions.invoke("generateGoogleMeet", {
          tenant_slug: "bwball",
          team_id: form.team_id,
          title: form.title.trim(),
        });
        meetingUrl = meetRes.data?.meeting_url || "";
      }

      const startIso = new Date(form.start_at).toISOString();
      const endIso = form.end_at
        ? new Date(form.end_at).toISOString()
        : new Date(new Date(form.start_at).getTime() + 90 * 60 * 1000).toISOString();

      // Infer sport from selected team if not manually chosen
      const chosenTeam = teams.find((t) => t.id === form.team_id);
      const inferredSport =
        form.sport ||
        sports.find((s) => s.id === chosenTeam?.sport)?.name ||
        "";

      const payload = {
        tenant_slug: "bwball",
        title: form.title.trim(),
        event_type: form.event_type,
        type: legacyTypeFor(form.event_type),
        team: form.team_id,
        start: form.start_at,
        start_at: startIso,
        end_at: endIso,
        timezone: form.timezone || "America/New_York",
        location: form.location.trim(),
        description: form.notes.trim(),
        notes: form.notes.trim(),
        meeting_url: meetingUrl,
        visibility_scope: form.visibility_scope,
        metadata: JSON.stringify({
          sport: inferredSport,
          team_id: form.team_id,
          season: form.season,
        }),
        sequence: event ? (Number(event.sequence) || 1) + 1 : 1,
      };

      if (event?.id) {
        await base44.entities.Event.update(event.id, payload);
        toast({ title: "Event updated", description: `Calendar sequence incremented to #${payload.sequence}.` });
      } else {
        await base44.entities.Event.create(payload);
        toast({ title: "Event created", description: "Added to the schedule and live .ics feeds." });
      }

      onOpenChange(false);
      onSaved?.();
    } catch {
      toast({ title: "Could not save event", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {event ? "Edit event" : "Create event"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-2 space-y-4">
          <div>
            <label htmlFor="ev-title" className={LABEL}>Event title</label>
            <input
              id="ev-title"
              required
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. 14U Eagles Practice or Parent Season Kickoff"
              className={INPUT}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-type" className={LABEL}>Event type</label>
              <select
                id="ev-type"
                value={form.event_type}
                onChange={(e) => set({ event_type: e.target.value })}
                className={INPUT}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-vis" className={LABEL}>Visibility</label>
              <select
                id="ev-vis"
                value={form.visibility_scope}
                onChange={(e) => set({ visibility_scope: e.target.value })}
                className={INPUT}
              >
                {VISIBILITY_SCOPES.map((v) => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ev-sport" className={LABEL}>Sport</label>
              <select
                id="ev-sport"
                value={form.sport}
                onChange={(e) => set({ sport: e.target.value })}
                className={INPUT}
              >
                <option value="">All / Auto</option>
                {sports.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-team" className={LABEL}>Team</label>
              <select
                id="ev-team"
                value={form.team_id}
                onChange={(e) => set({ team_id: e.target.value })}
                className={INPUT}
              >
                {allowProgramScope ? <option value="">Entire Program</option> : null}
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {[t.age_group, t.name].filter(Boolean).join(" ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-season" className={LABEL}>Season</label>
              <input
                id="ev-season"
                list="bw-seasons-list"
                value={form.season}
                onChange={(e) => set({ season: e.target.value })}
                placeholder="e.g. Spring 2027"
                className={INPUT}
              />
              <datalist id="bw-seasons-list">
                {seasons.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-start" className={LABEL}>Start (America/New_York)</label>
              <input
                id="ev-start"
                type="datetime-local"
                required
                value={form.start_at}
                onChange={(e) => set({ start_at: e.target.value })}
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="ev-end" className={LABEL}>End</label>
              <input
                id="ev-end"
                type="datetime-local"
                value={form.end_at}
                onChange={(e) => set({ end_at: e.target.value })}
                className={INPUT}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-loc" className={LABEL}>Location / Field address</label>
            <input
              id="ev-loc"
              value={form.location}
              onChange={(e) => set({ location: e.target.value })}
              placeholder="e.g. Big Walnut High School Diamond #1, Sunbury, OH"
              className={INPUT}
            />
          </div>

          <div className="border border-border bg-secondary/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ev-meet" className={LABEL}>Google Meet link</label>
              {canGenerateMeet ? (
                <button
                  type="button"
                  onClick={createMeetLink}
                  disabled={generatingMeet}
                  className={cn(BTN.ghost, "px-2.5 py-1 text-[10px]")}
                >
                  {generatingMeet ? <Loader2 className="h-3 w-3 animate-spin" /> : <Video className="h-3 w-3" />}
                  Generate Google Meet Link
                </button>
              ) : null}
            </div>
            <input
              id="ev-meet"
              type="url"
              value={form.meeting_url}
              onChange={(e) => set({ meeting_url: e.target.value })}
              placeholder="https://meet.google.com/..."
              className={cn(INPUT, "mt-1.5")}
            />
            {canGenerateMeet && !form.meeting_url ? (
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={form.auto_meet}
                  onChange={(e) => set({ auto_meet: e.target.checked })}
                />
                Automatically generate a Google Meet link when saving
              </label>
            ) : null}
          </div>

          <div>
            <label htmlFor="ev-notes" className={LABEL}>Notes &amp; instructions</label>
            <textarea
              id="ev-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
              placeholder="Arrival time, uniform color, rainout info..."
              className={cn(INPUT, "min-h-[80px] resize-y")}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenChange(false);
              }}
              className={BTN.ghost}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className={BTN.accent}
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {event ? "Save changes" : "Create event"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
