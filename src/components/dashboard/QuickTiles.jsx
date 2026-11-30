import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardList,
  HeartHandshake,
  Images,
  Users,
} from "lucide-react";

const TILES = [
  { label: "Enrollment", note: "Season paperwork", to: "/enrollment", icon: ClipboardList },
  { label: "Schedule", note: "Games & practices", to: "/schedule", icon: CalendarDays },
  { label: "Team hubs", note: "Rosters & links", to: "/members", icon: Users },
  { label: "Player legacy", note: "Records & cards", to: "/players", icon: Award },
  { label: "Parent resources", note: "Forms & travel", to: "/parents", icon: BookOpen },
  { label: "Gallery", note: "Team photos", to: "/gallery", icon: Images },
  { label: "Volunteer", note: "Sign up to help", to: "/volunteer", icon: HeartHandshake },
];

export default function QuickTiles() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TILES.map((tile) => {
        const Icon = tile.icon;
        return (
          <Link
            key={tile.to}
            to={tile.to}
            className="group border border-border bg-card p-3.5 transition-colors hover:border-accent"
          >
            <Icon className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <p className="mt-2.5 text-xs font-semibold leading-tight">{tile.label}</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">{tile.note}</p>
          </Link>
        );
      })}
    </div>
  );
}