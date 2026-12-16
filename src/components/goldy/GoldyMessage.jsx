import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

// A single turn in the Goldy conversation. Goldy's replies render markdown so
// her deep links are real, tappable links; the member's own words stay plain.
export default function GoldyMessage({ role, content }) {
  const isGoldy = role !== "user";

  return (
    <div className={cn("flex w-full gap-2", isGoldy ? "justify-start" : "justify-end")}>
      {isGoldy ? (
        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-display text-[11px] font-bold text-accent">
          G
        </span>
      ) : null}

      <div
        className={cn(
          "max-w-[85%] px-3.5 py-2.5 text-[13px] leading-relaxed",
          isGoldy
            ? "rounded-2xl rounded-tl-sm border border-border bg-card text-foreground"
            : "rounded-2xl rounded-br-sm bg-primary text-primary-foreground"
        )}
      >
        {isGoldy ? (
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>,
              ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>,
              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
              strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
              a: ({ children, href }) => (
                <a
                  href={href}
                  target={href?.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
                >
                  {children}
                </a>
              ),
              code: ({ children }) => (
                <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11px]">{children}</code>
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        ) : (
          <p className="whitespace-pre-wrap">{content}</p>
        )}
      </div>
    </div>
  );
}