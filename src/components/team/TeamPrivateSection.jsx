import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, UserPlus } from "lucide-react";
import { Image } from "@/components/ui/image";
import InviteDrawer from "@/components/onboarding/InviteDrawer";
import PhotoLightbox, { usePhotoLightbox } from "@/components/photos/PhotoLightbox";
import { useCollection, useSiteData } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { stageOf } from "@/lib/playerStatus";
import { displayPhotoTitle, toLightboxPhoto } from "@/lib/photoTitle";
import { BTN } from "@/lib/styles";

export default function TeamPrivateSection({ team }) {
  const { isApproved, canViewTeam, canInviteForTeam } = useMembership();
  const { sports } = useSiteData();
  const { items: media } = useCollection("MediaAsset", "sort_order");
  const { items: playersRaw } = useCollection("Player", "sort_order");
  const players = (playersRaw || []).filter((p) => p.allow_profile_visibility !== false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const lightbox = usePhotoLightbox();

  const teamSport = sports.find((s) => s.id === team.sport);
  const sportKey = String(teamSport?.slug || teamSport?.name || "")
    .toLowerCase()
    .includes("basket")
    ? "basketball"
    : "baseball";
  const teamLabel = [team.age_group, team.name].filter(Boolean).join(" ");
  const showInvite = canInviteForTeam(team.id);

  if (!canViewTeam(team.id)) {
    return (
      <div className="flex flex-col gap-3 border border-dashed border-border bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
          <div>
            <p className="text-sm font-semibold">Roster, private gallery and team files are members only</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {isApproved
                ? "Ask an administrator to link your account to this team — access is approved by hand."
                : "Approved families, coaches and staff can sign in to see them."}
            </p>
          </div>
        </div>
        <Link
          to="/membership"
          className="shrink-0 border border-border px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/80 hover:border-accent hover:text-accent"
        >
          Request access
        </Link>
      </div>
    );
  }

  const photos = media.filter(
    (asset) => !asset.archived && asset.image && asset.team === team.id && asset.privacy !== "public"
  );
  const previewPhotos = photos.slice(0, 6);
  // A current roster is active athletes only; retired and alumni players keep
  // their records but never sit on an active team sheet.
  const roster = players.filter(
    (p) => p.team === team.id && p.active !== false && stageOf(p) === "active"
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow text-muted-foreground">Team roster</p>
          {showInvite ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setInviteOpen(true);
              }}
              className={BTN.accent}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite Player / Family
            </button>
          ) : null}
        </div>
        {roster.length ? (
          <ul className="mt-3 divide-y divide-border border border-border bg-card">
            {roster.map((player) => (
              <li key={player.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-medium">{player.name}</span>
                <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  {player.positions ? <span>{player.positions}</span> : null}
                  <span className="num font-semibold text-foreground/70">
                    {player.jersey_number ? `#${player.jersey_number}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
            No roster has been entered for this team yet.
          </p>
        )}
      </div>

      <div>
        <p className="eyebrow text-muted-foreground">Private gallery</p>
        {previewPhotos.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {previewPhotos.map((asset, index) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => lightbox.openAt(index)}
                className="block aspect-square overflow-hidden border border-border bg-card"
                aria-label={`View ${displayPhotoTitle(asset.title, teamLabel || "Team photo")}`}
              >
                <Image
                  src={asset.image}
                  alt={displayPhotoTitle(asset.title, teamLabel || "Team photo")}
                  fittingType="fill"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
            No team-only photos yet.
          </p>
        )}
      </div>

      <InviteDrawer
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultSports={[sportKey]}
        teamLabel={teamLabel}
      />

      <PhotoLightbox
        open={lightbox.open}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndexChange={lightbox.setIndex}
        photos={previewPhotos.map((asset) =>
          toLightboxPhoto(asset, { tag: teamLabel || "Team gallery" })
        )}
      />
    </div>
  );
}