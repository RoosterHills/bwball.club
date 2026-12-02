import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import SportWatermark from "@/components/sport/SportWatermark";
import PlayerAvatar from "@/components/players/PlayerAvatar";
import FollowButton from "@/components/players/FollowButton";
import { teamShortName } from "@/lib/selectors";
import { stageLabel } from "@/lib/playerStatus";
import { BTN } from "@/lib/styles";

export default function PlayerHero({
  player,
  team,
  sport,
  photoCount,
  cardCount,
  seasons = 0,
  isOwner,
  ownership,
  onOwnership,
  onAddPhoto,
}) {
  const banner = player.banner_photo || player.favorite_memory_photo;
  const seasonLabel =
    seasons === 1 ? "1 season played" : seasons > 1 ? `${seasons} seasons played` : null;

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
        <PlayerAvatar
          player={player}
          size="xl"
          onAddPhoto={onAddPhoto}
          showPrompt={Boolean(onAddPhoto)}
        />

        <div className="min-w-0 flex-1">
          <p className="eyebrow text-accent">
            {[sport?.name, stageLabel(player)].filter(Boolean).join(" · ")}
          </p>
          <h1 className="display mt-2 text-4xl leading-[0.92] sm:text-5xl">{player.name}</h1>
          <p className="mt-3 text-sm text-primary-foreground/70">
            {[
              teamShortName(team) || null,
              player.positions || null,
              player.jersey_number ? `#${player.jersey_number}` : null,
              seasonLabel,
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

        <div className="w-full shrink-0 sm:w-44">
          {isOwner ? (
            <p className="eyebrow border border-accent/40 px-3 py-2 text-center text-accent">
              You manage this profile
            </p>
          ) : ownership?.status === "pending" ? (
            <p className="eyebrow border border-primary-foreground/25 px-3 py-2 text-center text-primary-foreground/60">
              Ownership pending
            </p>
          ) : (
            <button type="button" onClick={onOwnership} className={`${BTN.accent} w-full`}>
              {ownership?.status === "denied" ? "Request again" : "Request ownership"}
            </button>
          )}

          <FollowButton
            targetId={player.id}
            targetName={player.name}
            extra={{ team: player.team || "" }}
            tone="dark"
            className="mt-2 w-full"
          />
          <p className="mt-1.5 text-center text-[10px] leading-relaxed text-primary-foreground/45">
            Following adds {String(player.name || "them").split(" ")[0]} to My Players
          </p>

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