import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, X } from "lucide-react";
import GoldyMessage from "./GoldyMessage";
import { cn } from "@/lib/utils";

const STARTERS = [
  "How do I join the club?",
  "When is our next game?",
  "How do trading cards work?",
  "How do I invite families?",
];

// The conversation surface: header, transcript, and composer.
export default function GoldyPanel({ messages, isThinking, isReady, onSend, onClose }) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef(null);
  const hasAsked = messages.some((message) => message.role === "user");

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isThinking]);

  const submit = (text) => {
    const value = (text ?? draft).trim();
    if (!value || isThinking || !isReady) return;
    onSend(value);
    setDraft("");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden border border-border bg-background shadow-2xl">
      <div className="flex items-center gap-3 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-display text-sm font-bold text-accent-foreground">
          G
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.12em]">Goldy</p>
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-primary-foreground/60">
            Clubhouse Concierge
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Goldy"
          className="flex h-8 w-8 items-center justify-center rounded-full text-primary-foreground/70 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3.5 py-4">
        {messages.map((message, index) => (
          <GoldyMessage key={index} role={message.role} content={message.content} />
        ))}

        {isThinking ? (
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Goldy is checking
          </div>
        ) : null}

        {!hasAsked && isReady && !isThinking ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => submit(starter)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-[11px] font-medium text-foreground/75 transition-colors hover:border-accent/60 hover:text-foreground"
              >
                {starter}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="border-t border-border bg-card px-2.5 py-2.5"
      >
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            disabled={!isReady}
            placeholder={isReady ? "Ask Goldy anything about the club" : "Goldy is getting ready"}
            className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[13px] outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isThinking || !isReady}
            aria-label="Send message"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity",
              (!draft.trim() || isThinking || !isReady) && "opacity-35"
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}