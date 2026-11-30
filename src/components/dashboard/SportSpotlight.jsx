import { Link } from "react-router-dom";
import SportMark from "@/components/sport/SportMark";

// Division card for the member dashboard: the sport's own field, mark, and voice.
export default function SportSpotlight({ sport, note }) {
  return (
    <Link to={`/${sport.slug}`} className="group relative block overflow-hidden border border-border">
      <div className="absolute inset-0" style={{ background: sport.mark?.bg }} />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 88% 18%, ${sport.accent}47, transparent 58%)`,
        }}
      />
      <div className="relative flex items-center gap-2 px-4 py-4">
        <div className="min-w-0 flex-1">
          <p className="eyebrow" style={{ color: sport.accent }}>
            {sport.wordmark}
          </p>
          <p className="mt-1.5 text-sm font-semibold leading-tight text-white">{sport.spotline}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-white/55">
            {note || "Season enrollment for placed players."}
          </p>
        </div>
        <SportMark mark={sport.mark} bare className="h-20 w-16 shrink-0" />
      </div>
    </Link>
  );
}