import { useState } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { BTN, INPUT, LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

const parseEmails = (text) =>
  String(text || "")
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

export default function SendEmailModal({ open, onOpenChange, teams = [], allowProgramScope = true }) {
  const { toast } = useToast();
  const [teamId, setTeamId] = useState(allowProgramScope ? "" : teams[0]?.id || "");
  const [recipientText, setRecipientText] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    const recipients = parseEmails(recipientText);
    if (!recipients.length) {
      toast({ title: "Add at least one valid email address", variant: "destructive" });
      return;
    }
    if (!subject.trim() || !body.trim()) {
      toast({ title: "Subject and message are required", variant: "destructive" });
      return;
    }

    setSending(true);
    try {
      const res = await base44.functions.invoke("sendBrandedEmail", {
        tenant_slug: "bwball",
        team_id: teamId,
        recipients,
        subject: subject.trim(),
        body: body.trim(),
      });
      toast({
        title: "Email sent",
        description: `Delivered via Bcc to ${res.data?.recipient_count || recipients.length} recipient(s) as "${res.data?.sender_name || "BWBall Club"}".`,
      });
      setSubject("");
      setBody("");
      setRecipientText("");
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Could not send email",
        description: err?.message || "Verify your email permission and Workspace secrets.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-2xl">
            <Mail className="h-5 w-5 text-accent" />
            Send Team Email
          </DialogTitle>
          <DialogDescription>
            Sent from <strong>BWBall Club</strong> via Bcc so family emails stay private, with replies routed to both you and the club inbox.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSend} className="mt-2 space-y-4">
          <div>
            <label htmlFor="mail-team" className={LABEL}>Team scope</label>
            <select
              id="mail-team"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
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
            <label htmlFor="mail-recipients" className={LABEL}>Recipients (Bcc — comma or line separated)</label>
            <textarea
              id="mail-recipients"
              rows={2}
              required
              value={recipientText}
              onChange={(e) => setRecipientText(e.target.value)}
              placeholder="parent1@example.com, parent2@example.com"
              className={cn(INPUT, "min-h-[64px] resize-y font-mono text-xs")}
            />
          </div>

          <div>
            <label htmlFor="mail-subject" className={LABEL}>Subject</label>
            <input
              id="mail-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Saturday Game Time Update — Big Walnut Eagles"
              className={INPUT}
            />
          </div>

          <div>
            <label htmlFor="mail-body" className={LABEL}>Message</label>
            <textarea
              id="mail-body"
              rows={5}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your update for players and families..."
              className={cn(INPUT, "min-h-[120px] resize-y")}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => onOpenChange(false)} className={BTN.ghost}>
              Cancel
            </button>
            <button type="submit" disabled={sending} className={BTN.accent}>
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send via Bcc
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
