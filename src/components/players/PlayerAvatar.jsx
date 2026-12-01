import { Link } from "react-router-dom";
import { Camera } from "lucide-react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "BW";

const SIZES = {
  sm: "h-12 w-12",
  md: "h-20 w-20",
  lg: "h-28 w-28",
  xl: "h-40 w-40",
};

// One photo identity for the whole platform: profile, recruiting, cards and
// gallery all read the same athlete. With no photo yet, the club branded
// placeholder invites the family to finish the profile — and when the viewer can
// actually add one, the placeholder is the button that opens the upload.
export default function PlayerAvatar({
  player,
  size = "md",
  linkTo,
  showPrompt = true,
  onAddPhoto,
  className,
}) {
  const photo = player?.profile_photo || player?.photo || player?.recruiting_photo;
  const box = cn(SIZES[size] || SIZES.md, "relative shrink-0 overflow-hidden border border-border bg-primary", className);

  const placeholder = (
    <>
      <span className="absolute left-0 top-0 h-full w-1 bg-accent" aria-hidden="true" />
      <span
        className={cn(
          "num font-semibold text-primary-foreground/45",
          size === "sm" ? "text-xs" : size === "xl" ? "text-4xl" : "text-2xl"
        )}
      >
        {initials(player?.name)}
      </span>
      {showPrompt && size !== "sm" ? (
        <span className="mt-1 flex items-center gap-1 text-[8px] font-semibold uppercase tracking-[0.12em] text-accent">
          <Camera className="h-2.5 w-2.5" /> Add photo
        </span>
      ) : null}
    </>
  );

  const body = photo ? (
    <Image
      src={photo}
      alt={player?.name || "Player"}
      fittingType="fill"
      className="h-full w-full object-cover"
    />
  ) : onAddPhoto ? (
    <button
      type="button"
      onClick={onAddPhoto}
      aria-label={`Add a photo for ${player?.name || "this player"}`}
      className="relative flex h-full w-full flex-col items-center justify-center bg-primary text-primary-foreground transition-colors hover:bg-primary/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {placeholder}
    </button>
  ) : (
    <span className="relative flex h-full w-full flex-col items-center justify-center bg-primary text-primary-foreground">
      {placeholder}
    </span>
  );

  return linkTo ? (
    <Link to={linkTo} className={box} aria-label={`${player?.name || "Player"} profile`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}