import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  Camera,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Loader2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  BASEBALL_POSITIONS,
  BASKETBALL_POSITIONS,
  GRADE_LEVELS,
  INVITE_ROLES,
  ROLE_LABEL_MAP,
  SPORT_OPTIONS,
} from "@/lib/onboarding";
import ClaimAccountFlow from "@/components/onboarding/ClaimAccountFlow";
import JoinRequestForm from "@/components/onboarding/JoinRequestForm";

const FEATURE_CARDS = [
  {
    icon: CalendarDays,
    title: "Schedules & Events",
    desc: "Live practices, games, tournaments, and one-tap calendar sync straight to your phone.",
  },
  {
    icon: Camera,
    title: "Photo Galleries",
    desc: "Team and game-day photography organized by season so families never lose a memory.",
  },
  {
    icon: CreditCard,
    title: "Player Trading Cards",
    desc: "Collectible, print-ready Big Walnut trading cards celebrating every athlete and season.",
  },
  {
    icon: BarChart3,
    title: "Statistics",
    desc: "Season-by-season and career stats preserved accurately across baseball and basketball.",
  },
  {
    icon: Award,
    title: "Awards & Records",
    desc: "Program milestones, team achievements, and records honored across generations.",
  },
  {
    icon: GraduationCap,
    title: "Alumni History",
    desc: "A permanent digital yearbook following athletes from youth seasons through graduation and beyond.",
  },
  {
    icon: Users,
    title: "Family Access",
    desc: "Parents, guardians, and athletes stay connected in a private, youth-safe community hub.",
  },
  {
    icon: Smartphone,
    title: "Mobile Friendly",
    desc: "Built for the dugout, bleachers, and gym — fast and clear on every phone or tablet.",
  },
];

const INITIAL_FORM = {
  submission_type: "player",
  first_name: "",
  last_name: "",
  preferred_name: "",
  date_of_birth: "",
  current_school: "",
  grade_level: "",
  graduation_year: "",
  height: "",
  weight: "",
  sports_interested: ["baseball"],
  throwing_hand: "",
  batting_hand: "",
  preferred_baseball_positions: [],
  preferred_basketball_positions: [],
  parent1_name: "",
  parent1_email: "",
  parent1_phone: "",
  parent2_name: "",
  parent2_email: "",
  parent2_phone: "",
  player_email: "",
  player_phone: "",
  allow_photos: true,
  allow_trading_cards: true,
  allow_profile_visibility: true,
  background_notes: "",
};

export default function Join() {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const token = searchParams.get("token") || "";
  const claimToken = searchParams.get("claim") || "";
  const highlightClaim = !token && !claimToken && location.hash === "#claim";

  // Path 1 — Claim Account invite
  if (claimToken) {
    return <ClaimAccountFlow claimToken={claimToken} />;
  }

  // Path 2 — Public join request (no invite token)
  if (!token) {
    return <JoinRequestForm highlightClaim={highlightClaim} />;
  }

  return <ProgramInviteJoin token={token} toast={toast} />;
}

function ProgramInviteJoin({ token, toast }) {
  const [inviteInfo, setInviteInfo] = useState(null);
  const [inviteNotice, setInviteNotice] = useState("");
  const [step, setStep] = useState(0); // 0 = Value-first landing, 1..4 = Wizard, 5 = Confirmation
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await base44.functions.invoke("programOnboarding", {
          action: "validate",
          token,
        });
        if (cancelled) return;
        if (res.data?.valid && res.data.invite) {
          const inv = res.data.invite;
          setInviteInfo(inv);
          const suggestedRole = Array.isArray(inv.invited_roles) && inv.invited_roles[0]
            ? inv.invited_roles[0]
            : "player";
          const suggestedSports =
            Array.isArray(inv.suggested_sports) && inv.suggested_sports.length
              ? inv.suggested_sports
              : ["baseball"];
          const parts = String(inv.invitee_name || "").trim().split(/\s+/);
          setForm((cur) => ({
            ...cur,
            submission_type: suggestedRole,
            sports_interested: suggestedSports,
            first_name: cur.first_name || (suggestedRole !== "parent" ? parts[0] || "" : ""),
            last_name: cur.last_name || (suggestedRole !== "parent" ? parts.slice(1).join(" ") : ""),
            parent1_name: cur.parent1_name || (suggestedRole === "parent" ? inv.invitee_name || "" : ""),
          }));
        } else if (res.data?.reason === "expired") {
          setInviteNotice("This invite link has expired, but you can still create your free account below.");
        } else if (res.data?.reason === "revoked") {
          setInviteNotice("This invite link is no longer active. You can still submit a registration below.");
        }
      } catch {
        // Public landing still works cleanly without token metadata
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const isAthleteFamily = form.submission_type === "player" || form.submission_type === "parent";

  const stepLabels = useMemo(
    () =>
      isAthleteFamily
        ? ["Player Info", "Physical & Interests", "Family Contacts", "Permissions & Review"]
        : ["Your Info", "Contact Info", "Background & Privacy", "Review & Submit"],
    [isAthleteFamily]
  );

  const set = (patch) => setForm((cur) => ({ ...cur, ...patch }));

  const toggleInArray = (field, value) => {
    setForm((cur) => {
      const list = Array.isArray(cur[field]) ? cur[field] : [];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      return { ...cur, [field]: next };
    });
  };

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (!form.first_name.trim() || !form.last_name.trim()) {
        toast({ title: "First name and last name are required", variant: "destructive" });
        return false;
      }
      if (isAthleteFamily && (!form.date_of_birth || !form.current_school.trim() || !form.grade_level || !form.graduation_year.trim())) {
        toast({
          title: "Complete required player details",
          description: "Please fill in date of birth, current school, grade level, and graduation year.",
          variant: "destructive",
        });
        return false;
      }
    }
    if (targetStep === 2 && !isAthleteFamily) {
      if (!form.player_email.trim()) {
        toast({ title: "Please enter your email address", variant: "destructive" });
        return false;
      }
    }
    if (targetStep === 3 && isAthleteFamily) {
      if (!form.parent1_name.trim() || !form.parent1_email.trim() || !form.parent1_phone.trim()) {
        toast({
          title: "Parent / Guardian #1 contact required",
          description: "Please enter name, email, and phone for Parent / Guardian #1.",
          variant: "destructive",
        });
        return false;
      }
    }
    return true;
  };

  const nextStep = (e) => {
    e?.preventDefault?.();
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const prevStep = (e) => {
    e?.preventDefault?.();
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (isAthleteFamily && !validateStep(3)) {
      setStep(3);
      return;
    }
    if (!isAthleteFamily && !validateStep(2)) {
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const res = await base44.functions.invoke("programOnboarding", {
        action: "submit",
        invitation_token: token,
        ...form,
      });
      if (res.data?.error) {
        toast({ title: "Could not submit registration", description: res.data.error, variant: "destructive" });
        return;
      }
      setStep(5);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const detail = err?.response?.data?.error || err?.message || "Please try again.";
      toast({ title: "Could not submit registration", description: detail, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // STEP 0 — VALUE-FIRST LANDING PAGE (NO FORM SHOWN YET)
  if (step === 0) {
    return (
      <div className="min-h-screen bg-background">
        {/* Hero Band */}
        <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
          <div className="stitch absolute inset-0 opacity-35" aria-hidden="true" />
          <div className="shell relative py-14 sm:py-20">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-[3px] border border-accent/50 bg-accent/15 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                100% Free — No Cost to Participate
              </div>

              {inviteInfo ? (
                <div className="mt-5 border-l-4 border-accent bg-primary-foreground/5 px-4 py-3 text-sm">
                  <p className="font-semibold text-primary-foreground">
                    Welcome, {inviteInfo.invitee_name}! You&apos;ve been invited to join BWBall.club.
                  </p>
                  {inviteInfo.personal_note ? (
                    <p className="mt-1 text-primary-foreground/80">&ldquo;{inviteInfo.personal_note}&rdquo;</p>
                  ) : null}
                </div>
              ) : null}

              {inviteNotice ? (
                <p className="mt-4 text-xs text-accent">{inviteNotice}</p>
              ) : null}

              <p className="eyebrow mt-6 text-accent">Big Walnut Baseball &amp; Basketball</p>
              <h1 className="display mt-2 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
                One Program. Every Season. Every Player.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
                A place where athletes, families, coaches, and alumni stay connected through schedules,
                statistics, photos, trading cards, awards, records, and program history.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setStep(1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent-foreground transition-opacity hover:opacity-90"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-[4px] border border-primary-foreground/30 px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-primary-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Already have an account? Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* No-Cost Mission Callout */}
        <section className="border-b border-border bg-secondary/40">
          <div className="shell py-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    100% Free — No Cost to Participate
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    BWBall.club is a non-profit community program archive created solely to keep Big
                    Walnut athletes, families, coaches, and alumni connected across every season.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-accent" />
                Youth-Safe &amp; Coach Reviewed
              </div>
            </div>
          </div>
        </section>

        {/* 8 Feature Cards */}
        <section className="shell py-12 sm:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow text-accent">Built for Big Walnut Families</p>
            <h2 className="display mt-2 text-3xl sm:text-4xl">
              Everything our program needs, preserved in one place
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="flex flex-col border border-border bg-card p-5 transition-colors hover:border-accent/60"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-accent/30 bg-accent/10 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="display mt-4 text-lg">{card.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{card.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA */}
          <div className="mt-12 border border-accent/40 bg-card p-6 text-center sm:p-10">
            <p className="eyebrow text-accent">Ready to join the archive?</p>
            <h3 className="display mt-2 text-2xl sm:text-3xl">
              Create your free BWBall.club profile in 2 minutes
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
              Every registration is reviewed by our Big Walnut coaching staff so family contact info
              stays private and player histories stay accurate.
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setStep(1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-[4px] bg-accent px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent-foreground transition-opacity hover:opacity-90"
            >
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // STEP 5 — CONFIRMATION SCREEN
  if (step === 5) {
    return (
      <div className="shell py-14 sm:py-20">
        <div className="mx-auto max-w-xl border border-border bg-card p-6 text-center sm:p-10">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="eyebrow mt-4 text-accent">Registration Received</p>
          <h1 className="display mt-2 text-3xl">You&apos;re in the coaching staff review queue</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Thank you, <strong>{form.first_name} {form.last_name}</strong>! Our Big Walnut coaching
            staff will review your profile, link any existing program history or trading cards, and
            approve your family&apos;s access shortly.
          </p>
          <div className="mt-6 border border-border bg-secondary/40 p-4 text-left text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">What happens next?</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Coaches verify your submission and check for existing historical records so nothing is duplicated.</li>
              <li>Once approved, your family will have full access to schedules, photos, stats, and trading cards.</li>
              <li>There is never any cost to participate in BWBall.club.</li>
            </ul>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/" className={BTN.accent}>
              Return to BWBall.club
            </Link>
            <Link to="/schedule" className={BTN.ghost}>
              View Public Schedule
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // STEPS 1–4 — MULTI-STEP REGISTRATION WIZARD
  return (
    <div className="min-h-screen bg-secondary/30 py-8 sm:py-12">
      <div className="shell max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={prevStep}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {step === 1 ? "Back to Program Overview" : "Previous Step"}
          </button>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
            100% Free &middot; Step {step} of 4
          </span>
        </div>

        {/* Stepper */}
        <div className="mb-6 grid grid-cols-4 gap-2">
          {stepLabels.map((lbl, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={lbl}
                className={cn(
                  "border px-2.5 py-2 text-center",
                  active
                    ? "border-accent bg-accent/10 text-foreground"
                    : done
                      ? "border-emerald-500/40 bg-emerald-500/5 text-foreground"
                      : "border-border bg-card text-muted-foreground"
                )}
              >
                <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em]">
                  Step {num}
                </span>
                <span className="mt-0.5 block truncate text-[11px] font-medium">{lbl}</span>
              </div>
            );
          })}
        </div>

        <div className="border border-border bg-card p-5 sm:p-7">
          {/* STEP 1 */}
          {step === 1 ? (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-accent">Step 1 of 4</p>
                <h2 className="display mt-1 text-2xl">
                  {isAthleteFamily ? "Athlete Information" : "Tell us about yourself"}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose your role below. Parents registering an athlete can select Player or Parent / Guardian.
                </p>
              </div>

              <div>
                <label className={LABEL}>I am registering as</label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {INVITE_ROLES.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        set({ submission_type: r.key });
                      }}
                      className={cn(
                        "border px-3 py-2 text-left text-xs font-semibold transition-colors",
                        form.submission_type === r.key
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-accent/50"
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="j-first" className={LABEL}>
                    {isAthleteFamily ? "Player First Name *" : "First Name *"}
                  </label>
                  <input
                    id="j-first"
                    value={form.first_name}
                    onChange={(e) => set({ first_name: e.target.value })}
                    className={INPUT}
                    placeholder="e.g. Jordan"
                  />
                </div>
                <div>
                  <label htmlFor="j-last" className={LABEL}>
                    {isAthleteFamily ? "Player Last Name *" : "Last Name *"}
                  </label>
                  <input
                    id="j-last"
                    value={form.last_name}
                    onChange={(e) => set({ last_name: e.target.value })}
                    className={INPUT}
                    placeholder="e.g. Miller"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="j-pref" className={LABEL}>Preferred Name / Nickname</label>
                  <input
                    id="j-pref"
                    value={form.preferred_name}
                    onChange={(e) => set({ preferred_name: e.target.value })}
                    className={INPUT}
                    placeholder="Optional"
                  />
                </div>
                {isAthleteFamily ? (
                  <div>
                    <label htmlFor="j-dob" className={LABEL}>Date of Birth *</label>
                    <input
                      id="j-dob"
                      type="date"
                      value={form.date_of_birth}
                      onChange={(e) => set({ date_of_birth: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="j-grad-non" className={LABEL}>
                      {form.submission_type === "alumni" ? "Graduation Year" : "Graduation Year (Optional)"}
                    </label>
                    <input
                      id="j-grad-non"
                      value={form.graduation_year}
                      onChange={(e) => set({ graduation_year: e.target.value })}
                      className={INPUT}
                      placeholder="e.g. 2018"
                    />
                  </div>
                )}
              </div>

              {isAthleteFamily ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="j-school" className={LABEL}>Current School *</label>
                    <input
                      id="j-school"
                      value={form.current_school}
                      onChange={(e) => set({ current_school: e.target.value })}
                      className={INPUT}
                      placeholder="e.g. Big Walnut Middle"
                    />
                  </div>
                  <div>
                    <label htmlFor="j-grade" className={LABEL}>Grade Level *</label>
                    <select
                      id="j-grade"
                      value={form.grade_level}
                      onChange={(e) => set({ grade_level: e.target.value })}
                      className={INPUT}
                    >
                      <option value="">Select grade…</option>
                      {GRADE_LEVELS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="j-grad" className={LABEL}>Graduation Year *</label>
                    <input
                      id="j-grad"
                      value={form.graduation_year}
                      onChange={(e) => set({ graduation_year: e.target.value })}
                      className={INPUT}
                      placeholder="e.g. 2031"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className={LABEL}>Program Sports</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SPORT_OPTIONS.map((sp) => {
                      const checked = form.sports_interested.includes(sp.key);
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            toggleInArray("sports_interested", sp.key);
                          }}
                          className={cn(
                            "border px-3.5 py-2 text-xs font-semibold transition-colors",
                            checked
                              ? "border-accent bg-accent/15 text-foreground"
                              : "border-border bg-background text-muted-foreground"
                          )}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* STEP 2 — ATHLETE PHYSICAL & SPORT/POSITION INTERESTS */}
          {step === 2 && isAthleteFamily ? (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-accent">Step 2 of 4</p>
                <h2 className="display mt-1 text-2xl">Physical Info &amp; Position Interests</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Height and weight can be updated anytime as your athlete grows. Positions below are
                  strictly preferences — team assignments and jersey numbers are managed separately by coaches.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="j-height" className={LABEL}>Height</label>
                  <input
                    id="j-height"
                    value={form.height}
                    onChange={(e) => set({ height: e.target.value })}
                    className={INPUT}
                    placeholder={`e.g. 5'6"`}
                  />
                </div>
                <div>
                  <label htmlFor="j-weight" className={LABEL}>Weight</label>
                  <input
                    id="j-weight"
                    value={form.weight}
                    onChange={(e) => set({ weight: e.target.value })}
                    className={INPUT}
                    placeholder="e.g. 125 lbs"
                  />
                </div>
              </div>

              <div>
                <label className={LABEL}>Sports Interested In (Select all that apply)</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SPORT_OPTIONS.map((sp) => {
                    const checked = form.sports_interested.includes(sp.key);
                    return (
                      <button
                        key={sp.key}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          toggleInArray("sports_interested", sp.key);
                        }}
                        className={cn(
                          "border px-4 py-2 text-xs font-semibold transition-colors",
                          checked
                            ? "border-accent bg-accent/15 text-foreground"
                            : "border-border bg-background text-muted-foreground"
                        )}
                      >
                        {sp.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.sports_interested.includes("baseball") ? (
                <div className="space-y-4 border border-border bg-secondary/20 p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    Baseball Preferences
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="j-throw" className={LABEL}>Throwing Hand</label>
                      <select
                        id="j-throw"
                        value={form.throwing_hand}
                        onChange={(e) => set({ throwing_hand: e.target.value })}
                        className={INPUT}
                      >
                        <option value="">Select…</option>
                        <option value="Right">Right</option>
                        <option value="Left">Left</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="j-bat" className={LABEL}>Batting Hand</label>
                      <select
                        id="j-bat"
                        value={form.batting_hand}
                        onChange={(e) => set({ batting_hand: e.target.value })}
                        className={INPUT}
                      >
                        <option value="">Select…</option>
                        <option value="Right">Right</option>
                        <option value="Left">Left</option>
                        <option value="Switch">Switch</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={LABEL}>
                      Which positions does your athlete enjoy playing? (Baseball)
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {BASEBALL_POSITIONS.map((pos) => {
                        const checked = form.preferred_baseball_positions.includes(pos);
                        return (
                          <button
                            key={pos}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              toggleInArray("preferred_baseball_positions", pos);
                            }}
                            className={cn(
                              "border px-2.5 py-1.5 text-left text-xs transition-colors",
                              checked
                                ? "border-accent bg-accent/15 font-semibold text-foreground"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            {pos}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {form.sports_interested.includes("basketball") ? (
                <div className="space-y-3 border border-border bg-secondary/20 p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    Basketball Preferences
                  </p>
                  <div>
                    <label className={LABEL}>
                      Which positions does your athlete enjoy playing? (Basketball)
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {BASKETBALL_POSITIONS.map((pos) => {
                        const checked = form.preferred_basketball_positions.includes(pos);
                        return (
                          <button
                            key={pos}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              toggleInArray("preferred_basketball_positions", pos);
                            }}
                            className={cn(
                              "border px-2.5 py-1.5 text-left text-xs transition-colors",
                              checked
                                ? "border-accent bg-accent/15 font-semibold text-foreground"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            {pos}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* STEP 2 — COACH / STAFF / ALUMNI CONTACT */}
          {step === 2 && !isAthleteFamily ? (
            <div className="space-y-4">
              <div>
                <p className="eyebrow text-accent">Step 2 of 4</p>
                <h2 className="display mt-1 text-2xl">Contact Information</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Your email and phone are kept private to program leadership.
                </p>
              </div>
              <div>
                <label htmlFor="j-c-email" className={LABEL}>Email Address *</label>
                <input
                  id="j-c-email"
                  type="email"
                  value={form.player_email}
                  onChange={(e) => set({ player_email: e.target.value })}
                  className={INPUT}
                  placeholder="name@example.com"
                />
              </div>
              <div>
                <label htmlFor="j-c-phone" className={LABEL}>Mobile Phone</label>
                <input
                  id="j-c-phone"
                  type="tel"
                  value={form.player_phone}
                  onChange={(e) => set({ player_phone: e.target.value })}
                  className={INPUT}
                  placeholder="(614) 555-0199"
                />
              </div>
            </div>
          ) : null}

          {/* STEP 3 — FAMILY CONTACTS (ATHLETE/PARENT) */}
          {step === 3 && isAthleteFamily ? (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-accent">Step 3 of 4</p>
                <h2 className="display mt-1 text-2xl">Parent / Guardian &amp; Contact Info</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Guardian contact info is protected and only visible to Big Walnut coaching staff and admins.
                </p>
              </div>

              <div className="space-y-3 border border-border bg-secondary/20 p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  Parent / Guardian #1 (Required)
                </p>
                <div>
                  <label htmlFor="j-p1-name" className={LABEL}>Full Name *</label>
                  <input
                    id="j-p1-name"
                    value={form.parent1_name}
                    onChange={(e) => set({ parent1_name: e.target.value })}
                    className={INPUT}
                    placeholder="e.g. Sarah Miller"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="j-p1-email" className={LABEL}>Email *</label>
                    <input
                      id="j-p1-email"
                      type="email"
                      value={form.parent1_email}
                      onChange={(e) => set({ parent1_email: e.target.value })}
                      className={INPUT}
                      placeholder="parent@example.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="j-p1-phone" className={LABEL}>Phone *</label>
                    <input
                      id="j-p1-phone"
                      type="tel"
                      value={form.parent1_phone}
                      onChange={(e) => set({ parent1_phone: e.target.value })}
                      className={INPUT}
                      placeholder="(614) 555-0100"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 border border-border p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Parent / Guardian #2 (Optional)
                </p>
                <div>
                  <label htmlFor="j-p2-name" className={LABEL}>Full Name</label>
                  <input
                    id="j-p2-name"
                    value={form.parent2_name}
                    onChange={(e) => set({ parent2_name: e.target.value })}
                    className={INPUT}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="j-p2-email" className={LABEL}>Email</label>
                    <input
                      id="j-p2-email"
                      type="email"
                      value={form.parent2_email}
                      onChange={(e) => set({ parent2_email: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="j-p2-phone" className={LABEL}>Phone</label>
                    <input
                      id="j-p2-phone"
                      type="tel"
                      value={form.parent2_phone}
                      onChange={(e) => set({ parent2_phone: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 border border-border p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Player Direct Contact (Optional)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="j-pl-email" className={LABEL}>Player Email</label>
                    <input
                      id="j-pl-email"
                      type="email"
                      value={form.player_email}
                      onChange={(e) => set({ player_email: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                  <div>
                    <label htmlFor="j-pl-phone" className={LABEL}>Player Phone</label>
                    <input
                      id="j-pl-phone"
                      type="tel"
                      value={form.player_phone}
                      onChange={(e) => set({ player_phone: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* STEP 3 — COACH / STAFF / ALUMNI BACKGROUND */}
          {step === 3 && !isAthleteFamily ? (
            <div className="space-y-4">
              <div>
                <p className="eyebrow text-accent">Step 3 of 4</p>
                <h2 className="display mt-1 text-2xl">Background &amp; Privacy</h2>
              </div>
              <div>
                <label htmlFor="j-bg" className={LABEL}>
                  Program Connection / Notes (Optional)
                </label>
                <textarea
                  id="j-bg"
                  rows={4}
                  value={form.background_notes}
                  onChange={(e) => set({ background_notes: e.target.value })}
                  className={cn(INPUT, "min-h-[100px] resize-y")}
                  placeholder="Share the teams, seasons, or ways you're connected to Big Walnut Baseball & Basketball…"
                />
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 border border-border p-3 text-xs">
                <input
                  type="checkbox"
                  checked={form.allow_photos}
                  onChange={(e) => set({ allow_photos: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-foreground">Allow program photos</strong>
                  Include me in Big Walnut team and event photo galleries.
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 border border-border p-3 text-xs">
                <input
                  type="checkbox"
                  checked={form.allow_profile_visibility}
                  onChange={(e) => set({ allow_profile_visibility: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-foreground">Member directory visibility</strong>
                  Allow approved Big Walnut program members to view my profile in the archive.
                </span>
              </label>
            </div>
          ) : null}

          {/* STEP 4 — PERMISSIONS & REVIEW */}
          {step === 4 ? (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-accent">Step 4 of 4</p>
                <h2 className="display mt-1 text-2xl">Permissions &amp; Review</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Confirm your preferences and review your details before sending to the coaching staff.
                </p>
              </div>

              {isAthleteFamily ? (
                <div className="space-y-2.5">
                  <label className="flex cursor-pointer items-start gap-2.5 border border-border p-3 text-xs">
                    <input
                      type="checkbox"
                      checked={form.allow_photos}
                      onChange={(e) => set({ allow_photos: e.target.checked })}
                      className="mt-0.5"
                    />
                    <span>
                      <strong className="block text-foreground">Allow Photos</strong>
                      Permit game-day and team photos of my athlete in BWBall.club galleries.
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 border border-border p-3 text-xs">
                    <input
                      type="checkbox"
                      checked={form.allow_trading_cards}
                      onChange={(e) => set({ allow_trading_cards: e.target.checked })}
                      className="mt-0.5"
                    />
                    <span>
                      <strong className="block text-foreground">Allow Trading Cards</strong>
                      Include my athlete in collectible Big Walnut season trading cards.
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 border border-border p-3 text-xs">
                    <input
                      type="checkbox"
                      checked={form.allow_profile_visibility}
                      onChange={(e) => set({ allow_profile_visibility: e.target.checked })}
                      className="mt-0.5"
                    />
                    <span>
                      <strong className="block text-foreground">Allow Profile Visibility</strong>
                      Allow approved Big Walnut families and coaches to view this athlete&apos;s program archive profile.
                    </span>
                  </label>
                </div>
              ) : null}

              <div className="space-y-2 border border-border bg-secondary/30 p-4 text-xs">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                  Registration Summary
                </p>
                <p><strong>Role:</strong> {ROLE_LABEL_MAP[form.submission_type] || form.submission_type}</p>
                <p>
                  <strong>Name:</strong> {form.first_name} {form.last_name}
                  {form.preferred_name ? ` ("${form.preferred_name}")` : ""}
                </p>
                {isAthleteFamily ? (
                  <>
                    <p>
                      <strong>School &amp; Grade:</strong> {form.current_school || "—"} &middot;{" "}
                      {form.grade_level || "—"} (Class of {form.graduation_year || "—"})
                    </p>
                    <p>
                      <strong>Sports:</strong>{" "}
                      {form.sports_interested.length ? form.sports_interested.join(", ") : "—"}
                    </p>
                    {form.preferred_baseball_positions.length ? (
                      <p>
                        <strong>Preferred Baseball Positions:</strong>{" "}
                        {form.preferred_baseball_positions.join(", ")}
                      </p>
                    ) : null}
                    {form.preferred_basketball_positions.length ? (
                      <p>
                        <strong>Preferred Basketball Positions:</strong>{" "}
                        {form.preferred_basketball_positions.join(", ")}
                      </p>
                    ) : null}
                    <p>
                      <strong>Parent / Guardian #1:</strong> {form.parent1_name} ({form.parent1_email}
                      {form.parent1_phone ? ` · ${form.parent1_phone}` : ""})
                    </p>
                  </>
                ) : (
                  <p><strong>Contact Email:</strong> {form.player_email || "—"}</p>
                )}
              </div>
            </div>
          ) : null}

          {/* Footer Navigation */}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-border pt-4">
            <button type="button" onClick={prevStep} className={BTN.ghost}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            {step < 4 ? (
              <button type="button" onClick={nextStep} className={BTN.accent}>
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className={BTN.accent}
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Submit Free Registration
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
