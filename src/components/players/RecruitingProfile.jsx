import { Link } from "react-router-dom";
import { ExternalLink, Pencil, Video } from "lucide-react";
import { splitLines } from "@/lib/legacy";
import { linkList, hasRecruitingContent, SIDE_LABEL } from "@/lib/playerFields";
import { BTN, CARD } from "@/lib/styles";

const Facts = ({ items }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {items.map((item) => (
      <div key={item.label} className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-2">
        <dt className="eyebrow shrink-0 text-muted-foreground">{item.label}</dt>
        <dd className="min-w-0 text-right text-sm font-medium">{item.value || "\u2014"}</dd>
      </div>
    ))}
  </dl>
);

const TextBlock = ({ title, children }) =>
  children ? (
    <div>
      <h3 className="eyebrow text-muted-foreground">{title}</h3>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/80">{children}</p>
    </div>
  ) : null;

const LinkList = ({ title, links, icon: Icon }) =>
  links.length ? (
    <div>
      <h3 className="eyebrow text-muted-foreground">{title}</h3>
      <ul className="mt-2 space-y-1.5">
        {links.map((link) => (
          <li key={`${title}-${link.url}`}>
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-accent"
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{link.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

export default function RecruitingProfile({ player, team, canEdit, onEdit, canSeeContacts = false }) {
  const filled = hasRecruitingContent(player);
  const videos = linkList(player.video_links);
  const socials = linkList(player.social_links);
  const teamLine = [team?.age_group, team?.name].filter(Boolean).join(" ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="display text-2xl">Recruiting profile</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {[player.graduation_year ? `Class of ${player.graduation_year}` : null, teamLine]
              .filter(Boolean)
              .join(" · ") || "The athlete side of the record, separate from the statistics."}
          </p>
        </div>
        {canEdit ? (
          <button type="button" onClick={onEdit} className={BTN.small}>
            <Pencil className="mr-1.5 h-3 w-3" /> Edit profile
          </button>
        ) : null}
      </div>

      {!filled ? (
        <div className={CARD}>
          <div className="p-6 text-center">
            <p className="display text-lg">This profile is waiting on the family</p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">
              Photos, biography, video and recruiting details are managed by the athlete's approved
              owners. Request ownership below and the club will connect the record to your family.
            </p>
          </div>
        </div>
      ) : null}

      <div className={CARD}>
        <div className="border-b border-border/70 px-4 py-2.5">
          <h3 className="eyebrow text-muted-foreground">Player information</h3>
        </div>
        <div className="p-4">
          <Facts
            items={[
              { label: "Graduation", value: player.graduation_year },
              { label: "School", value: player.school },
              { label: "Height", value: player.height },
              { label: "Weight", value: player.weight },
              { label: "Bats", value: SIDE_LABEL[player.bats] || player.bats },
              { label: "Throws", value: SIDE_LABEL[player.throws] || player.throws },
              { label: "Primary position", value: player.primary_position || player.positions },
              { label: "Secondary position", value: player.secondary_position },
              ...(canSeeContacts || canEdit
                ? [
                    { label: "Contact", value: player.recruiting_email },
                    { label: "Coach contact", value: player.coach_contact },
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      {player.bio || player.academic_honors || player.future_goals || splitLines(player.achievements).length || splitLines(player.awards).length ? (
        <div className={CARD}>
          <div className="space-y-5 p-5">
            <TextBlock title="Biography">{player.bio}</TextBlock>
            <TextBlock title="Achievements">{splitLines(player.achievements).join("\n")}</TextBlock>
            <TextBlock title="Awards">{splitLines(player.awards).join("\n")}</TextBlock>
            <TextBlock title="Academic honors">{player.academic_honors}</TextBlock>
            <TextBlock title="Future goals">{player.future_goals}</TextBlock>
          </div>
        </div>
      ) : null}

      {videos.length || socials.length ? (
        <div className={CARD}>
          <div className="grid gap-6 p-5 sm:grid-cols-2">
            <LinkList title="Video" links={videos} icon={Video} />
            <LinkList title="Social" links={socials} icon={ExternalLink} />
          </div>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Statistics on this profile come from the Stats Vault and are never edited by hand.{" "}
        <Link to={`/players/${player.id}`} className="text-accent hover:underline">
          Open the full record →
        </Link>
      </p>
    </div>
  );
}