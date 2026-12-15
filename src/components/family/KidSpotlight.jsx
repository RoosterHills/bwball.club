import { Link } from "react-router-dom";
import { BookOpen, Share2 } from "lucide-react";
import { Image } from "@/components/ui/image";
import KidSwitcher from "./KidSwitcher";
import { teamShortName } from "@/lib/selectors";

/**
 * Above-the-fold athlete spotlight — portrait, jersey typography,
 * Open Yearbook + Share Card.
 */
export default function KidSpotlight({
  athletes = [],
  selected,
  team,
  sportName,
  onSelect,
  onShareCard,
  canShareCard = false,
  greeting,
  firstName,
}) {
  const player = selected;
  const portrait =
    player?.profile_photo || player?.photo || player?.card_photo || "";
  const jersey = String(player?.jersey_number || "").trim();
  const kidName = player?.preferred_name || player?.name || "Your athlete";

  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,hsl(var(--accent)/0.2),transparent_55%)]" />

      <div className="shell relative py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              {greeting}
            </p>
            <p className="display mt-1 text-2xl leading-none sm:text-3xl">{firstName}</p>
          </div>
        </div>

        <div className="mt-6">
          <KidSwitcher athletes={athletes} selectedId={player?.id} onSelect={onSelect} />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
          <div className="relative mx-auto w-full max-w-[280px] lg:mx-0 lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden bg-primary-foreground/5">
              {portrait ? (
                <Image
                  src={portrait}
                  alt={kidName}
                  fittingType="fill"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <span className="display text-6xl text-primary-foreground/15">
                    {jersey ? `#${jersey}` : "BW"}
                  </span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent opacity-70" />
              {jersey ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -right-1 select-none font-display text-[6.5rem] leading-none text-primary-foreground/[0.14] sm:text-[7.5rem]"
                >
                  {jersey}
                </span>
              ) : null}
            </div>
          </div>

          <div className="pb-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-foreground/45">
              {[sportName, teamShortName(team)].filter(Boolean).join(" · ") || "Big Walnut Ball Club"}
            </p>
            <h1 className="display mt-3 text-[2.75rem] leading-[0.9] sm:text-5xl lg:text-[3.6rem]">
              {kidName}
            </h1>
            {jersey ? (
              <p className="mt-3 text-sm text-primary-foreground/55">Jersey #{jersey}</p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={`/players/${player.id}`}
                className="inline-flex items-center gap-2 bg-accent px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition-colors hover:bg-accent/90"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open yearbook
              </Link>
              {canShareCard ? (
                <button
                  type="button"
                  onClick={onShareCard}
                  className="inline-flex items-center gap-2 border border-primary-foreground/25 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-foreground/85 transition-colors hover:border-accent hover:text-accent"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share card
                </button>
              ) : (
                <Link
                  to={`/players/${player.id}`}
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/55 transition-colors hover:text-accent"
                >
                  Trading cards →
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
