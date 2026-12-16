import { useMemo, useState } from "react";
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Mail,
  MapPin,
  Plus,
  Rss,
  ShieldCheck,
  Video,
} from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { LoadingBlock } from "@/components/site/Loading";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { useCalendarPermissions } from "@/hooks/useCalendarPermissions";
import { teamNameMap } from "@/lib/selectors";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  CANCELLED_BADGE,
  eventStart,
  eventTypeColor,
  eventTypeLabel,
  isEventCancelled,
  parseMeta,
  validEvents,
} from "@/lib/calendarUtils";
import EventDetailModal from "@/components/calendar/EventDetailModal";
import SubscribeModal from "@/components/calendar/SubscribeModal";
import EventEditorModal from "@/components/calendar/EventEditorModal";
import SendEmailModal from "@/components/calendar/SendEmailModal";
import PermissionsModal from "@/components/calendar/PermissionsModal";

const VIEWS = [
  { key: "month", label: "Month", icon: Calendar },
  { key: "week", label: "Week", icon: CalendarDays },
  { key: "agenda", label: "Agenda", icon: List },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

export default function Schedule() {
  const { teams, sports, events, loading, reload } = useSiteData();
  const { items: seasons } = useCollection("Season", "-created_date");
  const { items: subscriptions, reload: reloadSubs } = useCollection("CalendarSubscription", "-created_date");
  const membership = useMembership();
  const perms = useCalendarPermissions("bwball");

  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [sportFilter, setSportFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState(
    () => new URLSearchParams(window.location.search).get("team") || "all"
  );
  const [seasonFilter, setSeasonFilter] = useState("all");

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [permsOpen, setPermsOpen] = useState(false);

  const names = useMemo(() => teamNameMap(teams), [teams]);
  const sportById = useMemo(() => Object.fromEntries(sports.map((s) => [s.id, s.name])), [sports]);

  // Distinct seasons from Season entity + event metadata
  const seasonOptions = useMemo(() => {
    const set = new Set(seasons.map((s) => s.name).filter(Boolean));
    events.forEach((ev) => {
      const m = parseMeta(ev.metadata);
      if (m.season) set.add(m.season);
    });
    return [...set];
  }, [seasons, events]);

  const filteredEvents = useMemo(() => {
    return validEvents(events)
      .filter((ev) => (ev.tenant_slug || "bwball") === "bwball")
      .filter((ev) => perms.canViewEvent(ev))
      .filter((ev) => {
        const meta = parseMeta(ev.metadata);
        const evTeamId = meta.team_id || ev.team || "";
        const teamObj = teams.find((t) => t.id === evTeamId);
        const evSport = meta.sport || sportById[teamObj?.sport] || "";
        const evSeason = meta.season || teamObj?.season || "";

        if (teamFilter !== "all" && evTeamId && evTeamId !== teamFilter) return false;
        if (sportFilter !== "all" && evSport && evSport.toLowerCase() !== sportFilter.toLowerCase()) return false;
        if (seasonFilter !== "all" && evSeason && evSeason.toLowerCase() !== seasonFilter.toLowerCase()) return false;
        return true;
      })
      .sort((a, b) => new Date(eventStart(a)).getTime() - new Date(eventStart(b)).getTime());
  }, [events, perms, teamFilter, sportFilter, seasonFilter, teams, sportById]);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    filteredEvents.forEach((ev) => {
      const d = new Date(eventStart(ev));
      if (Number.isNaN(d.getTime())) return;
      const key = dateKey(d);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ev);
    });
    return map;
  }, [filteredEvents]);

  // Month grid days (Sunday through Saturday, 5 or 6 weeks)
  const monthDays = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  // Week grid days (Sunday through Saturday containing cursor)
  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const stepCursor = (delta) => {
    setCursor((cur) => {
      const next = new Date(cur);
      if (view === "week") next.setDate(cur.getDate() + delta * 7);
      else next.setMonth(cur.getMonth() + delta);
      return next;
    });
  };

  const todayKey = dateKey(new Date());
  const canCreate = perms.canCreateEvents(teamFilter === "all" ? "" : teamFilter);
  const canSendMail = perms.canSendEmails(teamFilter === "all" ? "" : teamFilter);

  const openCreate = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setEditingEvent(null);
    setEditorOpen(true);
  };

  const openEdit = (ev) => {
    setEditingEvent(ev);
    setEditorOpen(true);
  };

  const handleEventChanged = (next) => {
    // After hard delete, clear selection immediately so modals don't read a gone record.
    if (next == null) {
      setSelectedEvent(null);
      setEditingEvent(null);
    } else if (next?.id) {
      setSelectedEvent((cur) => (cur?.id === next.id ? { ...cur, ...next } : cur));
      setEditingEvent((cur) => (cur?.id === next.id ? { ...cur, ...next } : cur));
    }
    reload?.();
  };

  const periodTitle =
    view === "week"
      ? `${weekDays[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekDays[6].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
      : cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <>
      <PageHeader
        eyebrow="Schedule & Communication"
        title="Program calendar"
        art="club"
        intro="Practices, games, tournaments, and team meetings across Big Walnut baseball and basketball. Subscribe once to sync automatically with your phone."
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSubscribeOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-accent bg-accent px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-opacity hover:opacity-90"
          >
            <Rss className="h-3.5 w-3.5" />
            Subscribe to Calendar
          </button>
          {canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-primary-foreground/30 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Event
            </button>
          ) : null}
          {canSendMail ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setEmailOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-primary-foreground/30 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Team Email
            </button>
          ) : null}
          {perms.isOrgAdmin ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setPermsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-primary-foreground/30 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Permissions
            </button>
          ) : null}
        </div>
      </PageHeader>

      {loading ? (
        <LoadingBlock label="Loading calendar" />
      ) : (
        <div className="shell space-y-6 py-8">
          {/* Filter & View Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by sport"
                value={sportFilter}
                onChange={(e) => setSportFilter(e.target.value)}
                className="border border-border bg-background px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="all">All sports</option>
                {sports.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>

              <select
                aria-label="Filter by team"
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="border border-border bg-background px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="all">All teams</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {[t.age_group, t.name].filter(Boolean).join(" ")}
                  </option>
                ))}
              </select>

              {seasonOptions.length ? (
                <select
                  aria-label="Filter by season"
                  value={seasonFilter}
                  onChange={(e) => setSeasonFilter(e.target.value)}
                  className="border border-border bg-background px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="all">All seasons</option>
                  {seasonOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="flex items-center gap-1">
              {VIEWS.map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => setView(v.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors",
                      view === v.key
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-foreground/70 hover:border-accent hover:text-accent"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Navigation Bar (Month & Week) */}
          {view !== "agenda" ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepCursor(-1)}
                  aria-label="Previous"
                  className={cn(BTN.ghost, "px-2.5 py-1.5")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCursor(new Date())}
                  className={cn(BTN.ghost, "px-3 py-1.5 text-[10px]")}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => stepCursor(1)}
                  aria-label="Next"
                  className={cn(BTN.ghost, "px-2.5 py-1.5")}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <h2 className="display text-xl sm:text-2xl">{periodTitle}</h2>
            </div>
          ) : null}

          {/* MONTH VIEW */}
          {view === "month" ? (
            <div className="overflow-hidden border border-border bg-card">
              <div className="grid grid-cols-7 border-b border-border bg-secondary/40">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthDays.map((day) => {
                  const key = dateKey(day);
                  const inMonth = day.getMonth() === cursor.getMonth();
                  const isToday = key === todayKey;
                  const dayEvents = eventsByDay.get(key) || [];

                  return (
                    <div
                      key={key}
                      className={cn(
                        "min-h-[96px] border-b border-r border-border p-1.5 sm:min-h-[116px]",
                        !inMonth && "bg-secondary/20 text-muted-foreground/50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "inline-flex h-6 w-6 items-center justify-center font-mono text-xs font-semibold",
                            isToday && "rounded-full bg-accent text-accent-foreground"
                          )}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={cn(
                              "block w-full truncate border px-1.5 py-0.5 text-left text-[10px] font-medium transition-opacity hover:opacity-80",
                              eventTypeColor(eventTypeLabel(ev)),
                              isEventCancelled(ev) && "opacity-70 line-through decoration-[hsl(var(--destructive)/0.55)]"
                            )}
                          >
                            <span className="font-mono opacity-75">{formatTime(eventStart(ev))}</span>{" "}
                            {isEventCancelled(ev) ? "CANCELLED · " : ""}
                            {ev.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 ? (
                          <span className="block px-1 font-mono text-[9px] text-muted-foreground">
                            +{dayEvents.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* WEEK VIEW */}
          {view === "week" ? (
            <div className="grid gap-3 md:grid-cols-7">
              {weekDays.map((day) => {
                const key = dateKey(day);
                const isToday = key === todayKey;
                const dayEvents = eventsByDay.get(key) || [];

                return (
                  <div
                    key={key}
                    className={cn(
                      "flex min-h-[220px] flex-col border border-border bg-card p-3",
                      isToday && "border-accent"
                    )}
                  >
                    <div className="border-b border-border pb-2">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        {WEEKDAYS[day.getDay()]}
                      </p>
                      <p className={cn("display text-xl", isToday && "text-accent")}>
                        {day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    <div className="mt-2.5 flex-1 space-y-2">
                      {dayEvents.length ? (
                        dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={cn(
                              "block w-full border p-2 text-left transition-opacity hover:opacity-85",
                              eventTypeColor(eventTypeLabel(ev)),
                              isEventCancelled(ev) && "opacity-75"
                            )}
                          >
                            <p className="font-mono text-[10px] font-semibold">{formatTime(eventStart(ev))}</p>
                            {isEventCancelled(ev) ? (
                              <span className={cn(CANCELLED_BADGE, "mt-1")}>Cancelled</span>
                            ) : null}
                            <p
                              className={cn(
                                "mt-0.5 text-xs font-semibold leading-snug",
                                isEventCancelled(ev) && "line-through decoration-[hsl(var(--destructive)/0.55)]"
                              )}
                            >
                              {ev.title}
                            </p>
                            {ev.meeting_url && !isEventCancelled(ev) ? (
                              <span className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-80">
                                <Video className="h-3 w-3" /> Meet
                              </span>
                            ) : null}
                          </button>
                        ))
                      ) : (
                        <p className="pt-4 text-center text-[11px] text-muted-foreground/60">—</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* AGENDA / LIST VIEW */}
          {view === "agenda" ? (
            <div className="border border-border bg-card divide-y divide-border">
              {filteredEvents.length ? (
                filteredEvents.map((ev) => {
                  const start = new Date(eventStart(ev));
                  const typeLabel = eventTypeLabel(ev);
                  const meta = parseMeta(ev.metadata);
                  const teamName = names[meta.team_id || ev.team] || "Program-wide";

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-secondary/30"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-14 shrink-0 text-center">
                          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            {Number.isNaN(start.getTime())
                              ? ""
                              : start.toLocaleDateString("en-US", { month: "short" })}
                          </span>
                          <span className="display block text-2xl leading-none">
                            {Number.isNaN(start.getTime()) ? "—" : start.getDate()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em]",
                                eventTypeColor(typeLabel)
                              )}
                            >
                              {typeLabel}
                            </span>
                            {isEventCancelled(ev) ? <span className={CANCELLED_BADGE}>Cancelled</span> : null}
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                              {teamName}
                            </span>
                          </div>
                          <p
                            className={cn(
                              "mt-1 truncate text-base font-semibold",
                              isEventCancelled(ev) &&
                                "text-muted-foreground line-through decoration-[hsl(var(--destructive)/0.55)]"
                            )}
                          >
                            {ev.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span>{formatTime(eventStart(ev))}</span>
                            {ev.location ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-accent" /> {ev.location}
                              </span>
                            ) : null}
                            {ev.meeting_url ? (
                              <span className="inline-flex items-center gap-1 text-accent">
                                <Video className="h-3 w-3" /> Google Meet
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Details →
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No events match this filter yet.
                </p>
              )}
            </div>
          ) : null}
        </div>
      )}

      <EventDetailModal
        event={selectedEvent}
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
        teamName={names[parseMeta(selectedEvent?.metadata).team_id || selectedEvent?.team]}
        canEdit={perms.canCreateEvents(
          parseMeta(selectedEvent?.metadata).team_id || selectedEvent?.team || ""
        )}
        canManage={perms.canCancelOrDeleteEvent(selectedEvent)}
        onEdit={openEdit}
        onChanged={handleEventChanged}
      />

      <SubscribeModal
        open={subscribeOpen}
        onOpenChange={setSubscribeOpen}
        subscriptions={subscriptions}
        isAdmin={membership.isAdmin}
        onReload={reloadSubs}
      />

      <EventEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        event={editingEvent}
        teams={perms.allowedTeams(teams)}
        allowProgramScope={perms.hasProgramScope}
        sports={sports}
        seasons={seasons}
        canGenerateMeet={perms.canGenerateMeet(teamFilter === "all" ? "" : teamFilter)}
        canManage={perms.canCancelOrDeleteEvent(editingEvent)}
        teamLabel={names[parseMeta(editingEvent?.metadata).team_id || editingEvent?.team]}
        onSaved={handleEventChanged}
      />

      <SendEmailModal
        open={emailOpen}
        onOpenChange={setEmailOpen}
        teams={perms.allowedTeams(teams)}
        allowProgramScope={perms.hasProgramScope}
      />

      <PermissionsModal
        open={permsOpen}
        onOpenChange={setPermsOpen}
        teams={teams}
      />
    </>
  );
}
