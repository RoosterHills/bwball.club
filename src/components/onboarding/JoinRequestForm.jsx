import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Newspaper,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const WHO_OPTIONS = [
  { key: "player", label: "Player", relationship: "player" },
  { key: "parent_guardian", label: "Parent / Guardian", relationship: "parent" },
  { key: "grandparent", label: "Grandparent / Family", relationship: "grandparent" },
  { key: "family_member", label: "Sibling / Family", relationship: "other" },
  { key: "alumni", label: "Alumni / Supporter", relationship: "other" },
  { key: "fan_supporter", label: "Friend / Fan", relationship: "family_friend" },
];

/**
 * Face-first /join arrival — find your kid, then smart claim or a light join request.
 * Preserves check_email_claim, mint_claim_for_match, and submit_join_request.
 */
export default function JoinRequestForm({ highlightClaim = false }) {
  const { toast } = useToast();
  const [stage, setStage] = useState("find"); // find | connect | done
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null); // player suggestion or null
  const [mode, setMode] = useState("player"); // player | team | sport | new_player | coach
  const [form, setForm] = useState({
    community_role: "parent_guardian",
    relationship: "parent",
    message: "",
    name: "",
    email: "",
    phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [claimMatch, setClaimMatch] = useState(null);
  const [checkingClaim, setCheckingClaim] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const debounceRef = useRef(null);
  const claimHintRef = useRef(null);

  useEffect(() => {
    if (highlightClaim && claimHintRef.current) {
      claimHintRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [highlightClaim]);

  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));

  const runSearch = (value) => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    const q = String(value || "").trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await base44.functions.invoke("programOnboarding", {
          action: "search_follow",
          query: q,
        });
        const rows = Array.isArray(res.data?.results) ? res.data.results : [];
        // Players first, then teams, then sports — supporters can pick any of these.
        const order = { player: 0, team: 1, sport: 2 };
        setSuggestions(
          [...rows]
            .filter((item) => item.type === "player" || item.type === "team" || item.type === "sport")
            .sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9))
        );
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 200);
  };

  const pickFollow = (item) => {
    setSelected(item);
    const nextMode = item.type === "team" ? "team" : item.type === "sport" ? "sport" : "player";
    setMode(nextMode);
    setQuery(item.label);
    setSuggestions([]);
    setClaimMatch(null);
    setEmailTouched(false);
    if (nextMode === "team" || nextMode === "sport") {
      set({ community_role: "fan_supporter", relationship: "family_friend" });
    } else {
      set({ community_role: "parent_guardian", relationship: "parent" });
    }
    setStage("connect");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startNewPlayer = () => {
    setSelected(null);
    setMode("new_player");
    setClaimMatch(null);
    set({ community_role: "parent_guardian", relationship: "parent" });
    setStage("connect");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startCoach = () => {
    setSelected(null);
    setMode("coach");
    setClaimMatch(null);
    set({ community_role: "coach", relationship: "coach" });
    setStage("connect");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const backToFind = () => {
    setStage("find");
    setClaimMatch(null);
    setSelected(null);
    setMode("player");
  };

  const checkSmartClaim = async (playerId, email) => {
    if (!playerId || !email || !email.includes("@")) {
      setClaimMatch(null);
      return null;
    }
    setCheckingClaim(true);
    try {
      const res = await base44.functions.invoke("programOnboarding", {
        action: "check_email_claim",
        player_id: playerId,
        email,
      });
      if (res.data?.match) {
        setClaimMatch(res.data);
        return res.data;
      }
      setClaimMatch(null);
      return null;
    } catch {
      setClaimMatch(null);
      return null;
    } finally {
      setCheckingClaim(false);
    }
  };

  const startSmartClaim = async () => {
    if (!selected?.id || !form.email.trim()) return;
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke("programOnboarding", {
        action: "mint_claim_for_match",
        player_id: selected.id,
        email: form.email.trim().toLowerCase(),
        name: form.name.trim() || selected.label,
        origin: window.location.origin,
      });
      if (res.data?.error) {
        toast({ title: "Could not start claim", description: res.data.error, variant: "destructive" });
        return;
      }
      if (res.data?.claim_token) {
        window.location.href = `/join?claim=${encodeURIComponent(res.data.claim_token)}`;
      }
    } catch (err) {
      toast({
        title: "Could not start claim",
        description: err?.response?.data?.error || err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!form.name.trim() || !form.email.trim()) {
      toast({ title: "Name and email are required", variant: "destructive" });
      return;
    }

    const followLabel =
      mode === "new_player"
        ? form.message.trim() || "New player not on a roster yet"
        : mode === "coach"
          ? form.message.trim() || "Coach / staff join request"
          : selected
            ? selected.meta
              ? `${selected.label} (${selected.meta})`
              : selected.label
            : query;

    if (!followLabel) {
      toast({
        title: "Tell us who you're here for",
        description: "Pick a player, team, or sport — or add a short note.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (selected?.type === "player" && selected?.id) {
        const match =
          claimMatch?.match &&
          String(claimMatch.invitee_email || "").toLowerCase() === form.email.trim().toLowerCase()
            ? claimMatch
            : await checkSmartClaim(selected.id, form.email.trim().toLowerCase());
        if (match?.match) {
          await startSmartClaim();
          return;
        }
      }

      const res = await base44.functions.invoke("programOnboarding", {
        action: "submit_join_request",
        ...form,
        follow_query: selected?.label || query || followLabel,
        follow_label: followLabel,
        follow_player_id: selected?.type === "player" ? selected.id || "" : "",
        follow_team_id: selected?.type === "team" ? selected.id || "" : "",
        follow_sport_id:
          selected?.type === "sport"
            ? selected.id || ""
            : selected?.type === "team"
              ? selected.sport_id || ""
              : "",
      });
      if (res.data?.error) {
        toast({ title: "Could not send request", description: res.data.error, variant: "destructive" });
        return;
      }
      setStage("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast({
        title: "Could not send request",
        description: err?.response?.data?.error || err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (stage === "done") {
    return (
      <div className="min-h-screen bg-background">
        <div className="shell py-14 sm:py-20">
          <div className="mx-auto max-w-lg text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              You&apos;re on the list
            </p>
            <h1 className="display mt-2 text-3xl sm:text-4xl">
              Welcome to the Big Walnut clubhouse
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A coach will approve your request shortly. Create your free account with the same
              email you just used — once a coach approves, signing in unlocks your clubhouse.
              While you wait, the public schedule and news stay open.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link
                to={`/register?returnTo=${encodeURIComponent("/dashboard")}`}
                className="flex flex-col items-center gap-2 border border-accent/40 bg-accent/10 px-4 py-5 transition-colors hover:border-accent"
              >
                <UserPlus className="h-5 w-5 text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Create account
                </span>
              </Link>
              <Link
                to="/schedule"
                className="flex flex-col items-center gap-2 border border-border bg-card px-4 py-5 transition-colors hover:border-accent"
              >
                <CalendarDays className="h-5 w-5 text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Public schedule
                </span>
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Link
                to="/news"
                className="flex flex-col items-center gap-2 border border-border bg-card px-4 py-5 transition-colors hover:border-accent"
              >
                <Newspaper className="h-5 w-5 text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Club news
                </span>
              </Link>
              <Link
                to="/login"
                className="flex flex-col items-center gap-2 border border-border bg-card px-4 py-5 transition-colors hover:border-accent"
              >
                <Users className="h-5 w-5 text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Already have an account?
                </span>
              </Link>
            </div>
            <Link to="/" className={`${BTN.ghost} mt-8`}>
              Back to homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "connect") {
    const followName = selected?.label || "this athlete";
    const portrait = selected?.type === "player" ? selected?.photo || claimMatch?.player?.photo || "" : "";
    const matched = Boolean(claimMatch?.match) && selected?.type === "player";
    const isTeamOrSport = mode === "team" || mode === "sport";
    const connectEyebrow =
      mode === "coach"
        ? "Coach / staff"
        : mode === "new_player"
          ? "New player"
          : mode === "team"
            ? "Team supporter"
            : mode === "sport"
              ? "Program supporter"
              : "Yearbook connection";
    const connectTitle = selected
      ? mode === "team"
        ? `You're cheering for ${followName}`
        : mode === "sport"
          ? `You're following ${followName}`
          : `You're connecting to ${followName}'s Big Walnut page`
      : mode === "coach"
        ? "Join as coach or staff"
        : "Tell us about your new player";

    return (
      <div className="min-h-screen bg-background">
        {/* Yearbook bookplate */}
        <section className="border-b border-border bg-primary text-primary-foreground">
          <div className="shell py-8 sm:py-10">
            <button
              type="button"
              onClick={backToFind}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/55 transition-colors hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Find someone else
            </button>

            <div className="mt-6 flex items-center gap-4 sm:gap-5">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-primary-foreground/10 sm:h-24 sm:w-20">
                {portrait ? (
                  <Image
                    src={portrait}
                    alt={followName}
                    fittingType="fill"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground/35">
                    {mode === "team" ? "TEAM" : mode === "sport" ? "BW" : "BW"}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {connectEyebrow}
                </p>
                <h1 className="display mt-1 text-2xl leading-tight sm:text-3xl">{connectTitle}</h1>
                {selected?.meta ? (
                  <p className="mt-2 text-sm text-primary-foreground/65">{selected.meta}</p>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="shell max-w-lg space-y-8 py-8 sm:py-12">
          {/* Email first — smart claim gate (players only) */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Your email
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {selected?.type === "player"
                ? "If this email is already on their family record, we'll open their profile right away."
                : isTeamOrSport
                  ? "We'll approve you as a community supporter — schedules, news, and keepsakes to cheer with. No family contact info."
                  : "We'll use this to approve your request and keep you in the loop."}
            </p>
            <label htmlFor="join-email" className={`${LABEL} mt-4`}>
              Email *
            </label>
            <input
              id="join-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => {
                set({ email: e.target.value });
                setClaimMatch(null);
              }}
              onBlur={() => {
                setEmailTouched(true);
                if (selected?.type === "player" && selected?.id && form.email.trim()) {
                  checkSmartClaim(selected.id, form.email.trim().toLowerCase());
                }
              }}
              className={INPUT}
              placeholder="you@example.com"
            />
            {checkingClaim ? (
              <p className="mt-2 text-xs text-muted-foreground">
                <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                Checking the family record…
              </p>
            ) : null}
          </div>

          {matched ? (
            <div className="border border-accent/40 bg-accent/10 px-5 py-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                We found {followName}&apos;s profile
              </p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                This email is already linked to their Big Walnut page. Set your password next and
                you&apos;re in — no waiting in the join queue.
              </p>
              <div className="mt-4">
                <label htmlFor="claim-name" className={LABEL}>
                  Your name (optional)
                </label>
                <input
                  id="claim-name"
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  className={INPUT}
                  placeholder="e.g. Sarah Miller"
                />
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={startSmartClaim}
                className={`${BTN.accent} mt-5 w-full sm:w-auto`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Opening claim…
                  </>
                ) : (
                  <>
                    Continue to set password <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          ) : (
            <>
              {selected?.type === "player" &&
              emailTouched &&
              form.email.includes("@") &&
              !checkingClaim ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  New email for this page — that&apos;s perfect for grandparents, siblings, and
                  friends from GameChanger. Tell us who you are below.
                </p>
              ) : null}

              {mode !== "coach" ? (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                    Who are you?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {WHO_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          set({ community_role: opt.key, relationship: opt.relationship })
                        }
                        className={cn(
                          "rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                          form.community_role === opt.key
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-card text-muted-foreground hover:border-accent hover:text-accent"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <label htmlFor="join-name" className={LABEL}>
                  Your name *
                </label>
                <input
                  id="join-name"
                  required
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  className={INPUT}
                  placeholder="e.g. Linda Miller"
                />
              </div>

              <div>
                <label htmlFor="join-note" className={LABEL}>
                  Optional note
                </label>
                <input
                  id="join-note"
                  value={form.message}
                  onChange={(e) => set({ message: e.target.value })}
                  className={INPUT}
                  placeholder={
                    mode === "team" || mode === "sport"
                      ? "e.g. Local Nextec supporter from GameChanger"
                      : selected?.type === "player"
                        ? `e.g. ${String(selected.label).split(/\s+/)[0]}'s Grandma`
                        : mode === "coach"
                          ? "e.g. Assistant coach, BW Baseball"
                          : "e.g. New 2034 baseball player"
                  }
                />
              </div>

              <button type="submit" disabled={submitting} className={`${BTN.accent} w-full sm:w-auto`}>
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending…
                  </>
                ) : (
                  <>
                    Submit join request <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </>
          )}
        </form>
      </div>
    );
  }

  // ── FIND STAGE (default face-first landing) ─────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      <section className="border-b border-border bg-primary text-primary-foreground">
        <div className="shell py-8 sm:py-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            100% free · Big Walnut Ball Club
          </p>
          <h1 className="display mt-3 max-w-xl text-3xl leading-[0.95] sm:text-4xl lg:text-[2.75rem]">
            Join the Big Walnut sports community
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/70">
            Find your athlete, team, or sport — then connect in one warm step. Families claim kids;
            friends and local supporters can cheer for a whole roster.
          </p>
        </div>
      </section>

      <div
        id="claim"
        ref={claimHintRef}
        className="border-b border-border bg-secondary/40"
      >
        <div className="shell flex flex-wrap items-center justify-between gap-2 py-3.5 text-xs text-muted-foreground">
          <p>
            Have a claim link from email or text? Open it — it skips this screen.
          </p>
          <Link to="/login" className="font-semibold uppercase tracking-[0.12em] text-accent hover:underline">
            Member sign in
          </Link>
        </div>
      </div>

      <div className="shell max-w-xl py-8 sm:py-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          Who are you hoping to follow?
        </p>
        <h2 className="display mt-2 text-2xl sm:text-3xl">Find a player, team, or sport</h2>

        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const value = e.target.value;
              setQuery(value);
              runSearch(value);
            }}
            className="w-full rounded-[4px] border border-input bg-card py-4 pl-12 pr-12 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-accent focus:ring-2 focus:ring-accent/15"
            placeholder="e.g. Miller, Nextec Eagles, Baseball…"
            autoComplete="off"
            autoFocus
            aria-label="Search for a Big Walnut player, team, or sport"
          />
          {searching ? (
            <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-accent" />
          ) : null}
        </div>

        {suggestions.length ? (
          <ul className="mt-4 space-y-2">
            {suggestions.map((item) => (
              <li key={`${item.type}-${item.id}`}>
                <button
                  type="button"
                  onClick={() => pickFollow(item)}
                  className="flex w-full items-center gap-3 border border-border bg-card p-3 text-left transition-colors hover:border-accent"
                >
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden bg-secondary">
                    {item.photo ? (
                      <Image
                        src={item.photo}
                        alt=""
                        fittingType="fill"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/50">
                        {item.type === "team" ? "TEAM" : item.type === "sport" ? "SPORT" : "BW"}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold">{item.label}</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {item.type}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {item.meta ||
                        [item.sport_label, item.team_label, item.graduation_year ? `Class of ${item.graduation_year}` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                </button>
              </li>
            ))}
          </ul>
        ) : query.trim().length >= 2 && !searching ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No player, team, or sport matched that — try another spelling, or use a fallback below.
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={startNewPlayer}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/75 transition-colors hover:border-accent hover:text-accent"
          >
            <UserPlus className="h-3.5 w-3.5" />
            New player not on a roster yet
          </button>
          <button
            type="button"
            onClick={startCoach}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/75 transition-colors hover:border-accent hover:text-accent"
          >
            <Users className="h-3.5 w-3.5" />
            I&apos;m a Coach / Staff member
          </button>
        </div>
      </div>
    </div>
  );
}
