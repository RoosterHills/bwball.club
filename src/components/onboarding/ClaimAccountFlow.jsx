import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { signInWithProvider } from "@/lib/authMfaFlow";
import GoogleIcon from "@/components/GoogleIcon";

export default function ClaimAccountFlow({ claimToken }) {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoadingAuth, checkUserAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [claim, setClaim] = useState(null);
  const [player, setPlayer] = useState(null);
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const autoClaimStarted = useRef(false);

  const returnTo = `/join?claim=${encodeURIComponent(claimToken || "")}`;
  const inviteEmail = String(claim?.invitee_email || "").toLowerCase();

  useEffect(() => {
    if (!claimToken) {
      setLoading(false);
      setReason("missing");
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await base44.functions.invoke("programOnboarding", {
          action: "validate_claim",
          token: claimToken,
        });
        if (cancelled) return;
        if (res.data?.valid) {
          setClaim(res.data.invite);
          setPlayer(res.data.player);
          setReason("");
        } else {
          setReason(res.data?.reason || "not_found");
        }
      } catch {
        if (!cancelled) setReason("not_found");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [claimToken]);

  useEffect(() => {
    if (!isAuthenticated || !claim || done || autoClaimStarted.current) return;
    const userEmail = String(user?.email || "").toLowerCase();
    if (inviteEmail && userEmail && inviteEmail !== userEmail) return;
    autoClaimStarted.current = true;
    (async () => {
      setBusy(true);
      setError("");
      try {
        const res = await base44.functions.invoke("programOnboarding", {
          action: "complete_claim",
          token: claimToken,
        });
        if (res.data?.error) {
          setError(res.data.error);
          autoClaimStarted.current = false;
          return;
        }
        setDone(true);
        await checkUserAuth?.();
      } catch (err) {
        setError(err?.response?.data?.error || err?.message || "Could not complete claim.");
        autoClaimStarted.current = false;
      } finally {
        setBusy(false);
      }
    })();
  }, [isAuthenticated, claim, inviteEmail, user?.email, claimToken, done, checkUserAuth]);

  const handleRegister = async (e) => {
    e?.preventDefault?.();
    setError("");
    if (!inviteEmail) {
      setError("This claim invite is missing an email. Ask your coach to resend it.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await base44.auth.register({ email: inviteEmail, password });
      setShowOtp(true);
      toast({ title: "Check your email", description: "Enter the verification code to finish claiming." });
    } catch (err) {
      setError(err?.message || "Registration failed. Try signing in instead.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e) => {
    e?.preventDefault?.();
    setError("");
    setBusy(true);
    try {
      const result = await base44.auth.verifyOtp({ email: inviteEmail, otpCode });
      if (result?.access_token) base44.auth.setToken(result.access_token);
      const res = await base44.functions.invoke("programOnboarding", {
        action: "complete_claim",
        token: claimToken,
      });
      if (res.data?.error) {
        setError(res.data.error);
        return;
      }
      setDone(true);
      await checkUserAuth?.();
    } catch (err) {
      setError(err?.message || "Invalid verification code");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    try {
      await signInWithProvider("google", returnTo);
    } catch (err) {
      setError(err?.message || "Unable to sign in with Google");
    }
  };

  if (loading || isLoadingAuth) {
    return (
      <div className="shell flex min-h-[50vh] items-center justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
      </div>
    );
  }

  if (reason) {
    const copy = {
      missing: "This claim link is incomplete.",
      not_found: "We could not find this claim invite.",
      revoked: "This claim invite was revoked.",
      expired: "This claim invite has expired.",
      accepted: "This profile was already claimed.",
      not_claim: "This looks like a regular program invite.",
      player_missing: "The linked player profile is no longer available.",
    };
    return (
      <div className="shell py-14 sm:py-20">
        <div className="mx-auto max-w-lg border border-border bg-card p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <h1 className="display mt-4 text-2xl">{copy[reason] || "Claim invite unavailable"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You can still request to join the Big Walnut community, or ask a coach to resend your Claim Account invite.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to="/join" className={BTN.accent}>
              Join the Community
            </Link>
            {reason === "not_claim" ? (
              <Link to={`/join?token=${encodeURIComponent(claimToken)}`} className={BTN.ghost}>
                Open program invite
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="shell py-14 sm:py-20">
        <div className="mx-auto max-w-lg border border-border bg-card p-8 text-center sm:p-10">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="eyebrow mt-4 text-accent">Account Claimed</p>
          <h1 className="display mt-2 text-3xl">Welcome to BWBall.club</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            You&apos;re approved and linked to{" "}
            <strong className="text-foreground">{player?.name}</strong>. No extra review needed —
            open your club dashboard anytime.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard" className={BTN.accent}>
              Open my club <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </Link>
            <Link to="/schedule" className={BTN.ghost}>
              View schedule
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30">
      <section className="border-b border-border bg-primary text-primary-foreground">
        <div className="shell py-12 sm:py-16">
          <div className="inline-flex items-center gap-2 rounded-[3px] border border-accent/50 bg-accent/15 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            <UserCheck className="h-3.5 w-3.5" />
            Claim Account · Zero Friction
          </div>
          <h1 className="display mt-4 max-w-2xl text-4xl leading-tight sm:text-5xl">
            Welcome to BWBall.club
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/75">
            Your player profile has been created. Set your password (or sign in) to claim your
            account — no lengthy form, and no second admin approval.
          </p>
        </div>
      </section>

      <div className="shell grid gap-6 py-10 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="border border-border bg-card p-6">
          <p className="eyebrow text-accent">Pre-linked profile</p>
          <h2 className="display mt-2 text-2xl">{player?.name}</h2>
          <dl className="mt-5 space-y-3 text-sm">
            {player?.team_label ? (
              <div>
                <dt className="eyebrow text-muted-foreground">Team</dt>
                <dd className="mt-1 font-medium">{player.team_label}</dd>
              </div>
            ) : null}
            {player?.sport_label ? (
              <div>
                <dt className="eyebrow text-muted-foreground">Sport</dt>
                <dd className="mt-1 font-medium capitalize">{player.sport_label}</dd>
              </div>
            ) : null}
            {player?.graduation_year ? (
              <div>
                <dt className="eyebrow text-muted-foreground">Graduation year</dt>
                <dd className="mt-1 font-medium">{player.graduation_year}</dd>
              </div>
            ) : null}
            {claim?.invitee_name ? (
              <div>
                <dt className="eyebrow text-muted-foreground">Invited as</dt>
                <dd className="mt-1 font-medium">{claim.invitee_name}</dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-6 flex items-start gap-2 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p>
              Youth-safe claim: we never ask for jersey number, team assignment, Varsity/JV,
              awards, or captain status on this screen.
            </p>
          </div>
          {claim?.personal_note ? (
            <p className="mt-4 border-l-4 border-accent bg-secondary/50 px-3 py-2 text-xs italic text-muted-foreground">
              &ldquo;{claim.personal_note}&rdquo;
            </p>
          ) : null}
        </div>

        <div className="border border-border bg-card p-6">
          {busy && isAuthenticated ? (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              Linking your account…
            </div>
          ) : isAuthenticated ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Signed in as <strong className="text-foreground">{user?.email}</strong>.
                {inviteEmail && String(user?.email || "").toLowerCase() !== inviteEmail
                  ? ` Please switch to ${inviteEmail} to finish this claim.`
                  : " Finish claiming below if it did not start automatically."}
              </p>
              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
              {inviteEmail && String(user?.email || "").toLowerCase() !== inviteEmail ? (
                <Link to={`/login?returnTo=${encodeURIComponent(returnTo)}`} className={BTN.primary}>
                  Sign in with the invited email
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      const res = await base44.functions.invoke("programOnboarding", {
                        action: "complete_claim",
                        token: claimToken,
                      });
                      if (res.data?.error) {
                        setError(res.data.error);
                        return;
                      }
                      setDone(true);
                      await checkUserAuth?.();
                    } catch (err) {
                      setError(err?.response?.data?.error || err?.message || "Could not complete claim.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className={BTN.accent}
                >
                  {busy ? "Claiming…" : "Claim my account"}
                </button>
              )}
            </div>
          ) : showOtp ? (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 text-accent" />
                Code sent to {inviteEmail}
              </div>
              <div>
                <label className={LABEL} htmlFor="claim-otp">
                  Verification code
                </label>
                <input
                  id="claim-otp"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className={INPUT}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
              </div>
              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
              <button type="submit" disabled={busy} className={BTN.accent}>
                {busy ? "Verifying…" : "Verify & claim account"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <p className="eyebrow text-accent">Create your login</p>
                <h3 className="display mt-1 text-xl">Set a password for {inviteEmail || "your account"}</h3>
              </div>
              <div>
                <label className={LABEL} htmlFor="claim-email">
                  Email
                </label>
                <input
                  id="claim-email"
                  type="email"
                  value={inviteEmail}
                  readOnly
                  className={`${INPUT} bg-secondary/40`}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL} htmlFor="claim-pass">
                    Password
                  </label>
                  <input
                    id="claim-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={INPUT}
                    autoComplete="new-password"
                  />
                </div>
                <div>
                  <label className={LABEL} htmlFor="claim-pass2">
                    Confirm password
                  </label>
                  <input
                    id="claim-pass2"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={INPUT}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
              <button type="submit" disabled={busy} className={BTN.accent}>
                {busy ? "Creating…" : "Create account & claim"}
              </button>
              <button
                type="button"
                onClick={handleGoogle}
                className="flex w-full items-center justify-center gap-2 border border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:border-accent"
              >
                <GoogleIcon className="h-4 w-4" />
                Continue with Google
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Already registered?{" "}
                <Link
                  to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
                  className="font-medium text-accent hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
