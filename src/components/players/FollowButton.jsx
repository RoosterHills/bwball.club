import { useEffect, useState } from "react";
import { Bell, BellRing, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useFollows } from "@/hooks/useFollows";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

// Following is personalization only: it never grants editing rights.
export default function FollowButton({
  entity = "PlayerFollow",
  field = "player",
  targetId,
  targetName,
  extra = {},
  tone = "light",
  className,
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { refresh } = useFollows();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!user?.email || !targetId) {
      setLoading(false);
      return () => {
        alive = false;
      };
    }
    setLoading(true);
    base44.entities[entity]
      .filter({ [field]: targetId, user_email: user.email })
      .then((rows) => {
        if (!alive) return;
        setRow(rows[0] || null);
        setLoading(false);
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [entity, field, targetId, user?.email]);

  const toggle = async () => {
    if (!user?.email) {
      toast({ title: "Sign in to follow", description: "Following personalizes your club experience." });
      return;
    }
    setBusy(true);
    try {
      if (row) {
        await base44.entities[entity].delete(row.id);
        setRow(null);
      } else {
        const created = await base44.entities[entity].create({
          [field]: targetId,
          user_email: user.email,
          ...(field === "player" ? { player_name: targetName || "" } : { team_name: targetName || "" }),
          ...extra,
        });
        setRow(created);
      }
      await refresh();
    } catch {
      toast({ title: "Could not update your follows", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const active = Boolean(row);
  const toneClass =
    tone === "dark"
      ? active
        ? "border-accent/60 bg-accent/10 text-accent"
        : "border-primary-foreground/25 text-primary-foreground/70 hover:border-accent/50 hover:text-accent"
      : active
        ? "border-accent bg-accent/10 text-accent"
        : "border-border text-foreground/70 hover:border-accent hover:text-accent";

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || loading}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60",
        toneClass,
        className
      )}
    >
      {busy || loading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : active ? (
        <BellRing className="h-3 w-3" />
      ) : (
        <Bell className="h-3 w-3" />
      )}
      {active ? "Following" : "Follow"}
    </button>
  );
}