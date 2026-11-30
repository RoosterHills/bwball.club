import SportWatermark from "@/components/sport/SportWatermark";

export function LoadingBlock({ label = "Loading" }) {
  return (
    <div className="shell flex min-h-[40vh] items-center justify-center">
      <div className="flex items-center gap-3">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
        <span className="eyebrow text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

// Empty state. Passing `sport` weaves that division's artwork behind the message.
export function EmptyBlock({ children, sport = null }) {
  return (
    <div className="relative overflow-hidden border border-dashed border-border bg-card/50 px-5 py-10 text-center text-sm text-muted-foreground">
      {sport ? (
        <SportWatermark
          sport={sport}
          art="action"
          opacity={0.07}
          className="-right-6 -top-8 h-40 w-40"
        />
      ) : null}
      <span className="relative">{children}</span>
    </div>
  );
}