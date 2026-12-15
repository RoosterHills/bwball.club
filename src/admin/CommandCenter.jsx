import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Database,
  DollarSign,
  Handshake,
  MailPlus,
  MessageSquare,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useSiteData } from "@/hooks/useSiteData";
import { usePendingRegistrations } from "@/hooks/usePendingRegistrations";
import { daysAway, fmtDate, fmtTime } from "@/lib/format";
import { recordLine, teamNameMap, upcomingEvents } from "@/lib/selectors";
import { ACCESS_LABELS } from "@/hooks/useMembership";
import QuickActions from "@/admin/QuickActions";
import TeamGroupLinkCopy from "@/components/onboarding/TeamGroupLinkCopy";
import { BTN } from "@/lib/styles";

const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    Number(value) || 0
  );

const LEVEL_ORDER = ["platinum", "gold", "silver", "community"];

function Tile({ label, value, icon: Icon, note, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group border border-border bg-card p-4 text-left transition-colors hover:border-accent"
    >
      <div className="flex items-start justify-between">
        <span className="eyebrow text-muted-foreground">{label}</span>
        <Icon className="h-3.5 w-3.5 text-accent/70" strokeWidth={1.8} />
      </div>
      <p className="num mt-2 text-2xl font-semibold leading-none">
        {value === null ? "—" : value}
      </p>
      {note ? <p className="mt-1.5 text-[10px] text-muted-foreground">{note}</p> : null}
    </button>
  );
}

function Panel({ title, action, onOpen, section, children }) {
  return (
    <div className="border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
        <h3 className="display text-lg leading-none">{title}</h3>
        {action ? (
          <button
            type="button"
            onClick={() => onOpen(section)}
            className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
          >
            {action}
          </button>
        ) : null}
      </div>
      <div className="px-4 py-3.5">{children}</div>
    </div>
  );
}

// Revisiting the command center within a few seconds reuses the last numbers
// instead of firing six more calls at the entity limit.
const METRICS_TTL = 20 * 1000;
let metricsCache = null;

export default function CommandCenter({ onOpen }) {
  const { teams, sports, sponsors, events, announcements } = useSiteData();
  const { pendingCount: pendingOnboarding } = usePendingRegistrations();
  const [stats, setStats] = useState({
    pending: null,
    registrations: null,
    fees: null,
    prospects: null,
    imports: null,
  });
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    let alive = true;

    if (metricsCache && Date.now() - metricsCache.at < METRICS_TTL) {
      setStats(metricsCache.stats);
      setRequests(metricsCache.requests);
      return;
    }

    Promise.all([
      base44.entities.MembershipRequest.count({ status: "pending" }),
      base44.entities.Registration.count({ status: "open" }),
      base44.entities.MembershipRequest.filter(
        { status: "pending" },
        { sort: "-created_date", limit: 5 }
      ),
      base44.entities.Registration.aggregate({ query: { status: "open" }, sum: ["cost"] }),
      base44.entities.Prospect.count({ status: { $nin: ["committed", "declined", "archived"] } }),
      base44.entities.StatImport.count({ status: "committed" }),
    ]).then(([pending, registrations, requestPage, feeAgg, prospects, imports]) => {
      if (!alive) return;
      const nextStats = {
        pending,
        registrations,
        fees: feeAgg?.rows?.[0]?.sum_cost || 0,
        prospects,
        imports,
      };
      const nextRequests = requestPage?.items ?? [];
      metricsCache = { stats: nextStats, requests: nextRequests, at: Date.now() };
      setStats(nextStats);
      setRequests(nextRequests);
    });
    return () => {
      alive = false;
    };
  }, []);

  const names = teamNameMap(teams);
  const sportName = (id) => sports.find((sport) => sport.id === id)?.name || "";
  const soon = upcomingEvents(events).filter((event) => {
    const away = daysAway(event.start);
    return away !== null && away <= 14;
  });

  const sponsorLevels = LEVEL_ORDER.map((level) => ({
    level,
    count: sponsors.filter((sponsor) => (sponsor.level || "community") === level).length,
  }));

  const latestNews = [...announcements]
    .sort(
      (a, b) =>
        new Date(b.publish_date || b.created_date || 0) -
        new Date(a.publish_date || a.created_date || 0)
    )
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Top-level Invitations & Registration Queue card */}
      <TeamGroupLinkCopy />

      <div className="border border-accent/50 bg-accent/5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-accent">Invite &amp; Onboarding</p>
            <h3 className="display mt-1 text-2xl">Invitations, Join Requests &amp; Registration</h3>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted-foreground">
              Send Claim Account or program invites, approve community join requests in seconds, and
              review family registrations — never buried in a submenu.
            </p>
            {pendingOnboarding > 0 ? (
              <p className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                {pendingOnboarding} item{pendingOnboarding === 1 ? "" : "s"} waiting for review
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/invite" className={BTN.accent}>
              <MailPlus className="h-3.5 w-3.5" />
              Open Invite Workspace
            </Link>
            <button type="button" onClick={() => onOpen("onboarding")} className={BTN.ghost}>
              Open in Admin
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <Link
            to="/invite?tab=invites"
            className="border border-border bg-card px-3 py-3 text-left transition-colors hover:border-accent"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">Claim / Program Invite</p>
            <p className="mt-1 text-xs text-muted-foreground">Email + 1-click Copy SMS</p>
          </Link>
          <Link
            to="/invite?tab=joins"
            className="border border-border bg-card px-3 py-3 text-left transition-colors hover:border-accent"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">Join Requests</p>
            <p className="mt-1 text-xs text-muted-foreground">Approve · Deny · Message</p>
          </Link>
          <Link
            to="/invite?tab=queue"
            className="border border-border bg-card px-3 py-3 text-left transition-colors hover:border-accent"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
              Registration Queue {pendingOnboarding ? `(${pendingOnboarding})` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Approve · Merge · Archive</p>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <Tile
          label="Pending registrations"
          value={pendingOnboarding}
          icon={MailPlus}
          note="Invite review queue"
          onClick={() => onOpen("onboarding")}
        />
        <Tile
          label="Awaiting access"
          value={stats.pending}
          icon={ShieldCheck}
          note="Members to approve"
          onClick={() => onOpen("access")}
        />
        <Tile
          label="Prospects"
          value={stats.prospects}
          icon={UserPlus}
          note="Active pipeline"
          onClick={() => onOpen("prospects")}
        />
        <Tile
          label="Enrollment"
          value={stats.registrations}
          icon={ClipboardList}
          note="Open enrollment"
          onClick={() => onOpen("registrations")}
        />
        <Tile
          label="Next 14 days"
          value={soon.length}
          icon={CalendarDays}
          note="Games & practices"
          onClick={() => onOpen("events")}
        />
        <Tile
          label="Teams"
          value={teams.length}
          icon={Users}
          note="Active rosters"
          onClick={() => onOpen("teams")}
        />
        <Tile
          label="Fees listed"
          value={stats.fees === null ? null : money(stats.fees)}
          icon={DollarSign}
          note="Open enrollment"
          onClick={() => onOpen("registrations")}
        />
        <Tile
          label="Sponsors"
          value={sponsors.length}
          icon={Handshake}
          note="Active partners"
          onClick={() => onOpen("sponsors")}
        />
        <Link
          to="/vault"
          className="group border border-border bg-card p-4 text-left transition-colors hover:border-accent"
        >
          <div className="flex items-start justify-between">
            <span className="eyebrow text-muted-foreground">Stats vault</span>
            <Database className="h-3.5 w-3.5 text-accent/70" strokeWidth={1.8} />
          </div>
          <p className="num mt-2 text-2xl font-semibold leading-none">
            {stats.imports === null ? "—" : stats.imports}
          </p>
          <p className="mt-1.5 text-[10px] text-muted-foreground">Season imports on record</p>
        </Link>
      </div>

      <QuickActions onOpen={onOpen} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Needs attention" action="Review" section="access" onOpen={onOpen}>
          {requests.length ? (
            <ul className="space-y-3">
              {requests.map((request) => (
                <li key={request.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight">{request.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {ACCESS_LABELS[request.requested_level] || request.requested_level || "Member"} ·{" "}
                      {request.email}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {fmtDate(request.created_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="h-3.5 w-3.5 text-accent" />
              Nothing waiting. Every access request is handled.
            </p>
          )}
        </Panel>

        <Panel title="This week" action="Schedule" section="events" onOpen={onOpen}>
          {soon.length ? (
            <ul className="space-y-2.5">
              {soon.slice(0, 5).map((event) => (
                <li key={event.id} className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">{event.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {names[event.team] || "Club-wide"}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                  </div>
                  <span className="num shrink-0 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    {fmtDate(event.start)} · {fmtTime(event.start)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">No events in the next two weeks.</p>
          )}
        </Panel>

        <Panel title="Team management" action="Manage" section="teams" onOpen={onOpen}>
          {teams.length ? (
            <ul className="divide-y divide-border/70">
              {teams.map((team) => (
                <li key={team.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium leading-tight">
                      {[team.age_group, team.name].filter(Boolean).join(" ")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {sportName(team.sport) || "Club"}
                    </p>
                  </div>
                  <span className="num shrink-0 text-[11px] text-muted-foreground">
                    {recordLine(team)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">No teams created yet.</p>
          )}
        </Panel>

        <Panel title="Sponsorships" action="Manage" section="sponsors" onOpen={onOpen}>
          <ul className="space-y-2">
            {sponsorLevels.map((row) => (
              <li key={row.level} className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {row.level}
                </span>
                <span className="num text-sm font-semibold">{row.count}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/sponsors"
            className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
          >
            Sponsor page <ArrowRight className="h-3 w-3" />
          </Link>
        </Panel>

        <Panel title="Communications" action="Announcements" section="announcements" onOpen={onOpen}>
          {latestNews.length ? (
            <ul className="space-y-3">
              {latestNews.map((item) => (
                <li key={item.id}>
                  <p className="text-sm font-medium leading-snug">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {item.team ? names[item.team] : "Club-wide"} ·{" "}
                    {fmtDate(item.publish_date || item.created_date)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <MessageSquare className="h-3.5 w-3.5 text-accent" />
              No announcements posted yet.
            </p>
          )}
        </Panel>

        <Panel title="Finances" action="Enrollment" section="registrations" onOpen={onOpen}>
          <dl className="space-y-2 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Open enrollment fees</dt>
              <dd className="num font-semibold">
                {stats.fees === null ? "—" : money(stats.fees)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Open enrollment items</dt>
              <dd className="num font-semibold">{stats.registrations ?? "—"}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-muted-foreground">Active sponsors</dt>
              <dd className="num font-semibold">{sponsors.length}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
            Fees reflect the amounts listed on open enrollment items. Payments are collected
            through each enrollment link.
          </p>
        </Panel>
      </div>
    </div>
  );
}