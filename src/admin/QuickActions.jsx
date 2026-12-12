import { Link } from "react-router-dom";
import { Database, GitMerge, IdCard, ImagePlus, PencilLine, UserCog, UserPlus, Users } from "lucide-react";

const ACTIONS = [
  { label: "Invitations & Registration Queue", icon: UserPlus, to: "/invite" },
  { label: "Card sandbox", icon: IdCard, section: "sandbox" },
  { label: "Correct a statistic", icon: PencilLine, section: "corrections" },
  { label: "Import GameChanger stats", icon: Database, to: "/vault" },
  { label: "Merge athletes", icon: GitMerge, to: "/vault?tab=identity" },
  { label: "Assign coaches", icon: UserCog, section: "coaches" },
  { label: "Manage teams", icon: Users, section: "teams" },
  { label: "Generate trading cards", icon: IdCard, to: "/cards" },
  { label: "Review unclaimed players", icon: UserPlus, section: "claims" },
  { label: "Upload photos", icon: ImagePlus, section: "media" },
];

const ITEM =
  "flex items-center gap-2.5 border border-border px-3 py-3 text-left transition-colors hover:border-accent hover:text-accent";

// The six jobs an administrator does most often, one click from the dashboard.
export default function QuickActions({ onOpen }) {
  return (
    <div className="border border-border bg-card">
      <div className="border-b border-border/70 px-4 py-3">
        <h3 className="display text-lg leading-none">Quick actions</h3>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
        {ACTIONS.map(({ label, icon: Icon, to, section }) => {
          const body = (
            <>
              <Icon className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.8} />
              <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em]">
                {label}
              </span>
            </>
          );

          return to ? (
            <Link key={label} to={to} className={ITEM}>
              {body}
            </Link>
          ) : (
            <button key={label} type="button" onClick={() => onOpen(section)} className={ITEM}>
              {body}
            </button>
          );
        })}
      </div>
    </div>
  );
}