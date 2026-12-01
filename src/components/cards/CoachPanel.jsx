import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Send, Sparkles } from "lucide-react";
import { BTN, INPUT } from "@/lib/styles";
import { cn } from "@/lib/utils";

const QUICK = [
  "Which photo works best?",
  "Which stats should I use?",
  "What theme fits a recruiting card?",
];

export default function CoachPanel({ context = {} }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi, I'm your Trading Card Coach. Tell me what you want the card to say about the player and I'll point you to the photo, the numbers and the look that fit best.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (text) => {
    const question = String(text || "").trim();
    if (!question || busy) return;
    const next = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await base44.functions.invoke("cardCoach", {
        action: "chat",
        messages: next,
        ...context,
      });
      const reply = response.data?.reply;
      setMessages([
        ...next,
        { role: "assistant", content: reply || "I couldn't answer that one. Try asking another way." },
      ]);
    } catch {
      setError("The coach is unavailable right now. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
        <Sparkles className="h-3.5 w-3.5 text-accent" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Trading Card Coach</p>
      </div>

      <div className="max-h-[26vh] flex-1 space-y-2.5 overflow-y-auto px-3 py-3 sm:max-h-[38vh] lg:max-h-none">
        {messages.map((message, index) => (
          <div
            key={index}
            className={cn(
              "max-w-[92%] px-2.5 py-2 text-[12px] leading-relaxed",
              message.role === "user"
                ? "ml-auto bg-primary text-primary-foreground"
                : "bg-secondary/60 text-foreground/85"
            )}
          >
            {message.content}
          </div>
        ))}
        {busy ? (
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Coach is thinking</p>
        ) : null}
        {error ? <p className="text-[11px] text-destructive">{error}</p> : null}
      </div>

      <div className="border-t border-border px-3 py-2.5">
        <div className="flex flex-wrap gap-1.5">
          {QUICK.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              disabled={busy}
              className="border border-border px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-foreground/65 transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask the coach"
            className={cn(INPUT, "py-2 text-[13px]")}
            disabled={busy}
          />
          <button type="submit" className={cn(BTN.ghost, "px-3 py-2")} disabled={busy || !input.trim()}>
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}