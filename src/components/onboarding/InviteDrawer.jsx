import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCollection } from "@/hooks/useSiteData";
import SendInviteTab from "@/components/onboarding/SendInviteTab";

export default function InviteDrawer({
  open,
  onOpenChange,
  defaultSports = ["baseball"],
  teamLabel = "",
}) {
  const { items: invitations, reload } = useCollection("Invitation", "-created_date");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Invite Player / Family</DialogTitle>
          <DialogDescription>
            Send a branded HTML email and copy a ready-to-text SMS invite
            {teamLabel ? ` for ${teamLabel}` : ""}. There is never any cost to join BWBall.club.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-1">
          <SendInviteTab
            invitations={invitations}
            onReload={reload}
            defaultSports={defaultSports}
            teamLabel={teamLabel}
            compact
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
