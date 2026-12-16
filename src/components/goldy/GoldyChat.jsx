import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import GoldyAvatar from "./GoldyAvatar";
import GoldyPanel from "./GoldyPanel";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "goldy.conversation.id";

const GREETING = {
  role: "assistant",
  content:
    "Hey there, I'm **Goldy**, your BWBall.club clubhouse concierge. I can help you find schedules, yearbooks, stats, trading cards, and the right people to talk to. What can I help with today?",
};

// Goldy lives behind a floating button so she is one tap away from any page.
// The conversation is created on first open and remembered on this device.
export default function GoldyChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [isThinking, setIsThinking] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [status, setStatus] = useState("idle");
  const bootedRef = useRef(false);

  useEffect(() => {
    if (!isOpen || bootedRef.current) return;
    bootedRef.current = true;
    setStatus("booting");

    (async () => {
      try {
        const storedId = localStorage.getItem(STORAGE_KEY);
        let conv = null;
        if (storedId) {
          try {
            conv = await base44.agents.getConversation(storedId);
          } catch {
            conv = null;
          }
        }
        if (!conv?.id) {
          conv = await base44.agents.createConversation({
            agent_name: "goldy",
            metadata: {
              name: "Goldy concierge chat",
              description: "Conversation with the clubhouse concierge",
            },
          });
          localStorage.setItem(STORAGE_KEY, conv.id);
        }
        setConversation(conv);
        if (conv.messages?.length) setMessages([GREETING, ...conv.messages]);
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    })();
  }, [isOpen]);

  useEffect(() => {
    if (!conversation?.id) return;
    const unsubscribe = base44.agents.subscribeToConversation(conversation.id, (data) => {
      const next = data.messages || [];
      if (!next.length) return;
      setMessages([GREETING, ...next]);
      const last = next[next.length - 1];
      if (last?.role === "assistant" && last.content) setIsThinking(false);
    });
    return () => unsubscribe();
  }, [conversation?.id]);

  const send = async (text) => {
    if (!conversation || isThinking) return;
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setIsThinking(true);
    try {
      await base44.agents.addMessage(conversation, { role: "user", content: text });
    } catch {
      setIsThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I couldn't reach the clubhouse just now. Give it another try in a moment.",
        },
      ]);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Ask Goldy"
        className={cn(
          "group fixed bottom-20 right-3 z-50 flex h-12 w-12 items-center justify-center md:bottom-6 md:right-6",
          isOpen && "pointer-events-none opacity-0"
        )}
      >
        <GoldyAvatar size={44} />
        <span className="pointer-events-none absolute right-full top-1/2 mr-2 hidden -translate-y-1/2 whitespace-nowrap rounded-full border border-border bg-background px-3 py-1 text-[11px] font-semibold tracking-wide text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
          Ask Goldy
        </span>
      </button>

      {isOpen ? (
        <div className="fixed inset-x-3 bottom-20 top-[72px] z-50 md:inset-x-auto md:bottom-6 md:right-6 md:top-auto md:h-[min(620px,calc(100vh-3rem))] md:w-[380px]">
          {status === "error" ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 border border-border bg-background p-6 text-center shadow-2xl">
              <GoldyAvatar size={44} />
              <p className="text-sm font-medium">Goldy is available to signed-in members.</p>
              <p className="text-xs text-muted-foreground">
                Join the club or sign in and she will be right here.
              </p>
              <Link
                to="/join"
                onClick={() => setIsOpen(false)}
                className="mt-1 bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground"
              >
                Join or sign in
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground underline underline-offset-2"
              >
                Close
              </button>
            </div>
          ) : (
            <GoldyPanel
              messages={messages}
              isThinking={isThinking}
              isReady={status === "ready"}
              onSend={send}
              onClose={() => setIsOpen(false)}
            />
          )}
        </div>
      ) : null}
    </>
  );
}