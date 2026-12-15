import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import PlayerOwners from "@/components/players/PlayerOwners";
import RecruitingProfile from "@/components/players/RecruitingProfile";
import { BTN } from "@/lib/styles";

/**
 * Secondary drawer for ownership, recruiting, and edit tools —
 * keeps the yearbook spread clean for grandparents and fans.
 */
export default function ManageProfileSheet({
  open,
  onOpenChange,
  player,
  team,
  ownerships,
  isAdmin,
  isOwner,
  canSeeContacts,
  onChanged,
  onEditRecruiting,
  onEditFeaturedStats,
  onAddPhotos,
  onOpenStudio,
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="display text-2xl">Manage profile</SheetTitle>
          <SheetDescription className="text-sm leading-relaxed">
            Family access, recruiting details, and edit tools — tucked away so the yearbook page
            stays a keepsake.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-8 space-y-8 pb-10">
          {(isOwner || isAdmin) && (
            <div className="flex flex-wrap gap-2">
              {onAddPhotos ? (
                <button type="button" onClick={onAddPhotos} className={BTN.ghost}>
                  Add photos
                </button>
              ) : null}
              {onOpenStudio ? (
                <button type="button" onClick={onOpenStudio} className={BTN.ghost}>
                  Trading card studio
                </button>
              ) : null}
              {onEditFeaturedStats ? (
                <button type="button" onClick={onEditFeaturedStats} className={BTN.ghost}>
                  Featured stats
                </button>
              ) : null}
              {onEditRecruiting ? (
                <button type="button" onClick={onEditRecruiting} className={BTN.ghost}>
                  Edit recruiting
                </button>
              ) : null}
            </div>
          )}

          <section>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Family access
            </p>
            <div className="mt-3">
              <PlayerOwners
                player={player}
                ownerships={ownerships}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            </div>
          </section>

          <section>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Recruiting
            </p>
            <div className="mt-3">
              <RecruitingProfile
                player={player}
                team={team}
                canEdit={isOwner}
                canSeeContacts={canSeeContacts}
                onEdit={onEditRecruiting}
              />
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
