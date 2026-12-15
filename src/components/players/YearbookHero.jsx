import { Image } from "@/components/ui/image";
import FollowButton from "@/components/players/FollowButton";
import { teamShortName } from "@/lib/selectors";
import { stageLabel } from "@/lib/playerStatus";

const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "them";

/**
 * Cinematic yearbook spread — portrait + jersey typography + heritage line.
 * Ownership / admin chrome stays out of this emotional center.
 */
export default function YearbookHero({
  player,
  team,
  sport,
  seasons = 0,
  onManage,
  showManage = false,
  onAddPhoto,
}) {
  const portrait =
    player.profile_photo || player.photo || player.card_photo || player.banner_photo || "";
  const jersey = String(player.jersey_number || "").trim();
  const town =
    String(player.current_school || player.school || "")
      .replace(/middle|high|school|elementary/gi, "")
      .trim() || "Sunbury";
  const classLine = player.graduation_year ? `Class of ${player.graduation_year}` : null;
  const seasonLine =
    seasons === 1
      ? "1 Season in the Club"
      : seasons > 1
        ? `${seasons} Seasons in the Club`
        : player.first_season
          ? `Since ${player.first_season}`
          : null;
  const heritage = [town, classLine, seasonLine].filter(Boolean).join(" · ");
  const isActive = String(player.status || "active") === "active" || player.active !== false;
  const stage = stageLabel(player);

  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,hsl(var(--accent)/0.18),transparent_55%)]" />

      <div className="shell relative grid gap-8 py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end lg:gap-12 lg:py-14">
        {/* Portrait plane */}
        <div className="relative">
          <div className="relative aspect-[4/5] overflow-hidden bg-primary-foreground/5 sm:aspect-[5/6]">
            {portrait ? (
              <Image
                src={portrait}
                alt={player.name}
                fittingType="fill"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="display text-6xl text-primary-foreground/15 sm:text-7xl">
                  {jersey ? `#${jersey}` : "BW"}
                </span>
                <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/55">
                  Every season starts with swing one — add {firstName(player.name)}&apos;s first
                  photo to start their Big Walnut wall.
                </p>
                {onAddPhoto ? (
                  <button
                    type="button"
                    onClick={onAddPhoto}
                    className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent hover:underline"
                  >
                    Add photo
                  </button>
                ) : null}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent opacity-80" />
            {jersey ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-4 -right-1 select-none font-display text-[7.5rem] leading-none text-primary-foreground/[0.12] sm:text-[9.5rem] lg:text-[11rem]"
              >
                {jersey}
              </span>
            ) : null}
          </div>
        </div>

        {/* Nameplate */}
        <div className="relative pb-2 lg:pb-6">
          <div className="flex flex-wrap items-center gap-2">
            {sport?.name ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                {sport.name}
              </span>
            ) : null}
            {isActive ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--destructive))]">
                <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--destructive))]" />
                {stage === "Active" || !stage ? "This season" : stage}
              </span>
            ) : stage ? (
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-foreground/45">
                {stage}
              </span>
            ) : null}
          </div>

          <h1 className="display mt-4 text-[3.25rem] leading-[0.88] sm:text-6xl lg:text-[4.4rem]">
            {player.name}
          </h1>

          {heritage ? (
            <p className="mt-5 max-w-md text-sm leading-relaxed text-primary-foreground/70 sm:text-base">
              {heritage}
            </p>
          ) : (
            <p className="mt-5 max-w-md text-sm leading-relaxed text-primary-foreground/70">
              Big Walnut Ball Club · A permanent place in the program yearbook
            </p>
          )}

          <p className="mt-3 text-xs text-primary-foreground/45">
            {[teamShortName(team), player.positions].filter(Boolean).join(" · ")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <FollowButton
              targetId={player.id}
              targetName={player.name}
              extra={{ team: player.team || "" }}
              tone="dark"
              className="min-w-[140px]"
            />
            {showManage ? (
              <button
                type="button"
                onClick={onManage}
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/55 transition-colors hover:text-accent"
              >
                Manage profile
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
