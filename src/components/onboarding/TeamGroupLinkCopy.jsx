import { useState } from "react";
import { Check, Copy, MessageSquare } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { BTN } from "@/lib/styles";
import { cn } from "@/lib/utils";

export const TEAM_GROUP_JOIN_URL = "https://bwball.club/join";

export const TEAM_GROUP_SMS = `Join our Big Walnut team hub for live schedules, photos & player cards — 100% free: ${TEAM_GROUP_JOIN_URL}`;

/** One-click copy for GameChanger group chats / team SMS. */
export default function TeamGroupLinkCopy({ compact = false, className = "" }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState("");

  const copy = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast({ title: `${label} copied` });
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      toast({ title: "Could not copy", variant: "destructive" });
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => copy(TEAM_GROUP_SMS, "sms", "GameChanger message")}
        className={cn(BTN.accent, className)}
      >
        {copied === "sms" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        Copy Team Group Link
      </button>
    );
  }

  return (
    <div className={cn("border border-accent/50 bg-accent/5 p-4 sm:p-5", className)}>
      <p className="eyebrow text-accent">GameChanger · Team SMS</p>
      <h3 className="display mt-1 text-xl">Copy Team Group Link</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Drop this into a GameChanger group chat or team text so families can join BWBall.club in one tap.
      </p>
      <textarea
        readOnly
        rows={3}
        value={TEAM_GROUP_SMS}
        className="mt-3 w-full border border-border bg-background px-3 py-2 text-xs leading-relaxed"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => copy(TEAM_GROUP_SMS, "sms", "GameChanger message")}
          className={BTN.accent}
        >
          {copied === "sms" ? <Check className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
          Copy message + link
        </button>
        <button
          type="button"
          onClick={() => copy(TEAM_GROUP_JOIN_URL, "url", "Join link")}
          className={BTN.ghost}
        >
          {copied === "url" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy link only
        </button>
      </div>
    </div>
  );
}
