import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Newspaper,
  Search,
  Sparkles,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const WHO_OPTIONS = [
  { key: "parent_guardian", label: "Parent / Guardian" },
  { key: "grandparent", label: "Grandparent" },
  { key: "family_member", label: "Family Member" },
  { key: "coach", label: "Coach" },
  { key: "alumni", label: "Alumni" },
  { key: "fan_supporter", label: "Fan / Supporter" },
  { key: "other", label: "Other" },
];

const RELATIONSHIP_OPTIONS = [
  { key: "parent", label: "Parent" },
  { key: "grandparent", label: "Grandparent" },
  { key: "family_friend", label: "Family Friend" },
  { key: "coach", label: "Coach" },
  { key: "other", label: "Other" },
];

export default function JoinRequestForm({ highlightClaim = false }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    community_role: "parent_guardian",
    relationship: "parent",
    follow_query: "",
    follow_label: "",
    follow_player_id: "",
    follow_team_id: "",
    message: "",
    name: "",
    email: "",
    phone: "",
  });
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [claimMatch, setClaimMatch] = useState(null);
  const [checkingClaim, setCheckingClaim] = useState(false);
  const debounceRef = useRef(null);
  const claimRef = useRef(null);

  useEffect(() => {
    if (highlightClaim && claimRef.current) {
      claimRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [highlightClaim]);

  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));

  const runSearch = (query) => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    const q = String(query || "").trim();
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
        setSuggestions(Array.isArray(res.data?.results) ? res.data.results : []);
        setShowSuggest(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 220);
  };

  const pickSuggestion = (item) => {
    set({
      follow_query: item.label,
      follow_label: item.meta ? `${item.label} (${item.meta})` : item.label,
      follow_player_id: item.type === "player" ? item.id : "",
      follow_team_id: item.type === "team" ? item.id : "",
    });
    setShowSuggest(false);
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
    if (!form.follow_player_id || !form.email.trim()) return;
    setSubmitting(true);
    try {
      const res = await base44.functions.invoke("programOnboarding", {
        action: "mint_claim_for_match",
        player_id: form.follow_player_id,
        email: form.email.trim().toLowerCase(),
        name: form.name.trim(),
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
    if (!form.follow_query.trim() && !form.follow_label.trim()) {
      toast({
        title: "Who are you hoping to follow?",
        description: "Type a player, team, graduation year, or a short note.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      // Smart auto-claim: linked email on selected player → Claim Account path
      if (form.follow_player_id) {
        const match =
          claimMatch?.match &&
          String(claimMatch.invitee_email || "").toLowerCase() === form.email.trim().toLowerCase()
            ? claimMatch
            : await checkSmartClaim(form.follow_player_id, form.email.trim().toLowerCase());
        if (match?.match) {
          await startSmartClaim();
          return;
        }
      }

      const res = await base44.functions.invoke("programOnboarding", {
        action: "submit_join_request",
        ...form,
        follow_label: form.follow_label || form.follow_query,
      });
      if (res.data?.error) {
        toast({ title: "Could not send request", description: res.data.error, variant: "destructive" });
        return;
      }
      setDone(true);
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

  if (done) {
    return (
      <div className="shell py-14 sm:py-20">
        <div className="mx-auto max-w-xl border border-border bg-card p-6 text-center sm:p-10">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="eyebrow mt-4 text-accent">Request received</p>
          <h1 className="display mt-2 text-3xl">Thanks — we&apos;ve got your join request</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A Big Walnut coach or admin will review it in seconds when they&apos;re free. While you
            wait, browse public schedules, news, and public player cards.
          </p>
          <div className="mt-7 grid gap-2 sm:grid-cols-3">
            <Link to="/schedule" className="border border-border px-3 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] hover:border-accent">
              <CalendarDays className="mx-auto mb-1 h-4 w-4 text-accent" />
              Public Schedule
            </Link>
            <Link to="/news" className="border border-border px-3 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] hover:border-accent">
              <Newspaper className="mx-auto mb-1 h-4 w-4 text-accent" />
              Club News
            </Link>
            <Link to="/players" className="border border-border px-3 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] hover:border-accent">
              <Search className="mx-auto mb-1 h-4 w-4 text-accent" />
              Player Cards
            </Link>
          </div>
          <Link to="/" className={`${BTN.ghost} mt-6`}>
            Back to homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="stitch absolute inset-0 opacity-35" aria-hidden="true" />
        <div className="shell relative py-14 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-[3px] border border-accent/50 bg-accent/15 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              100% Free — Join the Big Walnut sports community
            </div>
            <h1 className="display mt-5 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
              Join the Big Walnut sports community
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/80">
              Tell us who you are and who you hope to follow. No login required to submit — coaches
              approve quickly, and you can browse public schedules while you wait.
            </p>
          </div>
        </div>
      </section>

      <div
        id="claim"
        ref={claimRef}
        className="border-b border-border bg-secondary/40"
      >
        <div className="shell flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">Already have a Claim Account invite?</p>
            <p className="text-xs text-muted-foreground">
              Open the link from your email or text — it looks like{" "}
              <code className="text-[10px]">/join?claim=…</code> and skips this form entirely.
            </p>
          </div>
          <Link to="/login" className={BTN.ghost}>
            Member sign in
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="shell max-w-2xl space-y-6 py-10 sm:py-14">
        <div className="border border-border bg-card p-5 sm:p-7">
          <p className="eyebrow text-accent">Who are you?</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {WHO_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => set({ community_role: opt.key })}
                className={cn(
                  "border px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                  form.community_role === opt.key
                    ? "border-accent bg-accent/15 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-accent/50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-border bg-card p-5 sm:p-7">
          <p className="eyebrow text-accent">Who are you hoping to follow?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Search by player name, team name, graduation year, or sport — or type a free-text note.
          </p>
          <div className="relative mt-3">
            <label htmlFor="follow-q" className={LABEL}>
              Player, team, or note
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="follow-q"
                value={form.follow_query}
                onChange={(e) => {
                  const value = e.target.value;
                  set({
                    follow_query: value,
                    follow_label: value,
                    follow_player_id: "",
                    follow_team_id: "",
                  });
                  runSearch(value);
                }}
                onFocus={() => suggestions.length && setShowSuggest(true)}
                onBlur={() => window.setTimeout(() => setShowSuggest(false), 150)}
                className={`${INPUT} pl-9`}
                placeholder="e.g. Jordan Miller, 2030, Baseball JV…"
                autoComplete="off"
              />
              {searching ? (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-accent" />
              ) : null}
            </div>
            {showSuggest && suggestions.length ? (
              <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto border border-border bg-card shadow-sm">
                {suggestions.map((item) => (
                  <li key={`${item.type}-${item.id}`}>
                    <button
                      type="button"
                      className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-secondary/60"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickSuggestion(item)}
                    >
                      <span className="font-medium">{item.label}</span>
                      <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                        {item.type}
                        {item.meta ? ` · ${item.meta}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="border border-border bg-card p-5 sm:p-7">
          <p className="eyebrow text-accent">Relationship</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {RELATIONSHIP_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => set({ relationship: opt.key })}
                className={cn(
                  "border px-3 py-2 text-xs font-semibold transition-colors",
                  form.relationship === opt.key
                    ? "border-accent bg-accent/15 text-foreground"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <label htmlFor="join-note" className={LABEL}>
              Optional note
            </label>
            <textarea
              id="join-note"
              rows={3}
              value={form.message}
              onChange={(e) => set({ message: e.target.value })}
              className={INPUT}
              placeholder="Tell us anything that helps verify your request."
            />
          </div>
        </div>

        <div className="border border-border bg-card p-5 sm:p-7">
          <p className="eyebrow text-accent">How can we reach you?</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="join-name" className={LABEL}>
                Full name *
              </label>
              <input
                id="join-name"
                required
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="join-email" className={LABEL}>
                Email *
              </label>
              <input
                id="join-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  set({ email: e.target.value });
                  setClaimMatch(null);
                }}
                onBlur={() => {
                  if (form.follow_player_id && form.email.trim()) {
                    checkSmartClaim(form.follow_player_id, form.email.trim().toLowerCase());
                  }
                }}
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="join-phone" className={LABEL}>
                Phone (optional)
              </label>
              <input
                id="join-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => set({ phone: e.target.value })}
                className={INPUT}
              />
            </div>
          </div>

          {claimMatch?.match ? (
            <div className="mt-5 border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
              <p className="font-semibold text-foreground">We recognized your linked email</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {claimMatch.player?.name
                  ? `${claimMatch.player.name} already has this email on file.`
                  : "This email is already linked to that player profile."}{" "}
                You can claim your account instantly — no waiting in the join queue.
              </p>
              <button
                type="button"
                disabled={submitting || checkingClaim}
                onClick={startSmartClaim}
                className={`${BTN.accent} mt-3`}
              >
                {submitting ? "Opening claim…" : "Claim my account now"}
                <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {checkingClaim ? (
            <p className="mt-3 text-xs text-muted-foreground">
              <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
              Checking for a linked family email…
            </p>
          ) : null}

          <button type="submit" disabled={submitting} className={`${BTN.accent} mt-6 w-full sm:w-auto`}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : claimMatch?.match ? (
              <>
                Claim account <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Submit join request <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
