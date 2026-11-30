import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import SportWatermark from "@/components/sport/SportWatermark";
import { seasonsTogether, teamShortName } from "@/lib/selectors";
import { BTN } from "@/lib/styles";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "BW";

export default function PlayerHero({ player, team, sport, photoCount, cardCount, claim, onClaim }) {
  const banner = player.banner_photo || player.favorite_memory_photo;
  const photo = player.profile_photo || player.photo;
  const together = seasonsTogether(team);

  return (
    <div className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
      {banner ? (
        <Image
          src={banner}
          alt=""
          fittingType="fill"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/90 to-primary/50" />
      <SportWatermark
        sport={sport?.slug}
        art="hero"
        opacity={0.16}
        blend="screen"
        className="-right-10 -top-24 h-[400px] w-[400px]"
      />

      <div className="shell relative flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:py-14">
        <div className="h-28 w-28 shrink-0 overflow-hidden border border-primary-foreground/20 bg-primary-foreground/5">
          {photo ? (
            <Image src={photo} alt={player.name} fittingType="fill" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="num text-3xl font-semibold text-primary-foreground/25">
                {initials(player.name)}
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="eyebrow text-accent">
            {[sport?.name, player.status?.replace(/_/g, " ")].filter(Boolean).join(" · ")}
          </p>
          <h1 className="display mt-2 text-4xl leading-[0.92] sm:text-5xl">{player.name}</h1>
          <p className="mt-3 text-sm text-primary-foreground/70">
            {[
              teamShortName(team) || null,
              player.positions || null,
              player.jersey_number ? `#${player.jersey_number}` : null,
              together ? `Season ${together.season} together` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "Club member"}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.14em] text-primary-foreground/50">
            <span>{photoCount} tagged photos</span>
            <span>{cardCount} trading cards</span>
            {player.first_season ? <span>Since {player.first_season}</span> : null}
          </div>
        </div>

        <div className="shrink-0">
          {claim?.status === "approved" ? (
            <p className="eyebrow border border-accent/40 px-3 py-2 text-accent">
              Linked to your account
            </p>
          ) : claim?.status === "pending" ? (
            <p className="eyebrow border border-primary-foreground/25 px-3 py-2 text-primary-foreground/60">
              Claim pending review
            </p>
          ) : (
            <button type="button" onClick={onClaim} className={BTN.accent}>
              {claim?.status === "denied" ? "Claim again" : "Claim this player"}
            </button>
          )}
          <Link
            to="/players"
            className="mt-2 block text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/50 transition-colors hover:text-accent"
          >
            All player records
          </Link>
        </div>
      </div>
    </div>
  );
}