import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { teamShortName } from "@/lib/selectors";
import { stageLabel } from "@/lib/playerStatus";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "BW";

export default function PlayerArchiveCard({ player, team, sport }) {
  const photo = player.profile_photo || player.photo;

  return (
    <Link
      to={`/players/${player.id}`}
      className="lift group block overflow-hidden border border-border bg-card"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-primary">
        {photo ? (
          <Image
            src={photo}
            alt={player.name}
            fittingType="fill"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="num text-4xl font-semibold text-primary-foreground/20">
              {initials(player.name)}
            </span>
          </div>
        )}
        {sport?.name ? (
          <span className="eyebrow absolute left-3 top-3 rounded-[3px] border border-primary-foreground/25 bg-primary/70 px-2 py-1 text-primary-foreground/80 backdrop-blur">
            {sport.name}
          </span>
        ) : null}
        {player.jersey_number ? (
          <span className="num absolute bottom-3 right-3 text-2xl font-semibold text-primary-foreground/70">
            #{player.jersey_number}
          </span>
        ) : null}
      </div>
      <div className="p-4">
        <p className="text-sm font-semibold leading-tight">{player.name}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {[teamShortName(team), player.positions].filter(Boolean).join(" · ") || "Club member"}
        </p>
        <p className="eyebrow mt-2.5 text-muted-foreground/70">
          {stageLabel(player)}
        </p>
      </div>
    </Link>
  );
}