import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useMembership } from "@/hooks/useMembership";
import { usePlayerLegacy } from "@/hooks/usePlayerLegacy";
import { useSiteData } from "@/hooks/useSiteData";
import MemberNotice from "@/components/membership/MemberNotice";
import { LoadingBlock } from "@/components/site/Loading";
import NotFoundBlock from "@/components/site/NotFoundBlock";
import YearbookHero from "@/components/players/YearbookHero";
import YearbookCardShowcase from "@/components/players/YearbookCardShowcase";
import YearbookTeamStrip from "@/components/players/YearbookTeamStrip";
import ManageProfileSheet from "@/components/players/ManageProfileSheet";
import ProfilePhotoDialog from "@/components/players/ProfilePhotoDialog";
import BulkPhotoDialog from "@/components/players/BulkPhotoDialog";
import PlayerStory from "@/components/players/PlayerStory";
import PlayerCollection from "@/components/players/PlayerCollection";
import PlayerCards from "@/components/players/PlayerCards";
import FeaturedStats from "@/components/players/FeaturedStats";
import FavoriteStatsDialog from "@/components/players/FavoriteStatsDialog";
import RecruitingEditDialog from "@/components/players/RecruitingEditDialog";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { playerPhotos, statLine } from "@/lib/legacy";
import { seasonsPlayed } from "@/lib/career";
import { playerActivity } from "@/lib/activity";
import { computeRanks } from "@/lib/stats";
import { EMPTY_SCOPE, applyScope } from "@/lib/statScope";
import { nextEventFor, teamDisplayName } from "@/lib/selectors";
import { photosAllowed, profileVisible, tradingCardsAllowed } from "@/lib/playerVisibility";

const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "this athlete";

export default function PlayerProfile() {
  const { playerId } = useParams();
  const { user } = useAuth();
  const { isAdmin, isCoach, isApproved, status } = useMembership();
  const { teams, sports, sponsors, events } = useSiteData();
  const legacy = usePlayerLegacy(playerId);
  const [player, setPlayer] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [access, setAccess] = useState({
    is_owner: false,
    can_see_pii: false,
    is_staff: false,
  });
  const [manageOpen, setManageOpen] = useState(false);
  const [favoriteOpen, setFavoriteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [peerStats, setPeerStats] = useState([]);
  const [scope, setScope] = useState(null);
  const [milestoneRules, setMilestoneRules] = useState([]);
  const [openStudioKey, setOpenStudioKey] = useState(0);

  useEffect(() => {
    let alive = true;
    base44.entities.TeamMilestone.filter({ active: true }, { sort: "sort_order", limit: 200 })
      .then((result) => {
        if (!alive) return;
        setMilestoneRules(Array.isArray(result) ? result : result.items || []);
      })
      .catch(() => alive && setMilestoneRules([]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setPlayer(null);
    setNotFound(false);
    setAccess({ is_owner: false, can_see_pii: false, is_staff: false });
    (async () => {
      try {
        const record = await base44.entities.Player.get(playerId);
        if (!alive) return;
        setPlayer(record);
        const accessRes = await base44.functions
          .invoke("playerPrivacy", { action: "check_access", player_id: playerId })
          .catch(() => null);
        const nextAccess = {
          is_owner: Boolean(accessRes?.data?.is_owner),
          can_see_pii: Boolean(accessRes?.data?.can_see_pii),
          is_staff: Boolean(accessRes?.data?.is_staff) || isAdmin || isCoach,
        };
        if (!alive) return;
        setAccess(nextAccess);
        if (nextAccess.can_see_pii) {
          const sens = await base44.functions
            .invoke("playerPrivacy", { action: "get_sensitive", player_id: playerId })
            .catch(() => null);
          if (alive && sens?.data?.sensitive) {
            setPlayer((cur) => (cur ? { ...cur, ...sens.data.sensitive } : cur));
          }
        }
      } catch {
        if (alive) setNotFound(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [playerId, isAdmin, isCoach]);

  useEffect(() => {
    if (!player?.team) {
      setPeerStats([]);
      return;
    }
    let alive = true;
    base44.entities.PlayerStat.filter({ team: player.team })
      .then((records) => alive && setPeerStats(records))
      .catch(() => alive && setPeerStats([]));
    return () => {
      alive = false;
    };
  }, [player?.team, legacy.stats.length]);

  const ranks = useMemo(
    () => (player ? computeRanks(peerStats, player.id) : {}),
    [peerStats, player]
  );

  useEffect(() => {
    if (scope !== null || !player || legacy.loading) return;
    const hasCurrentTeam =
      player.team && legacy.stats.some((stat) => stat.team === player.team);
    setScope(hasCurrentTeam ? { ...EMPTY_SCOPE, team: player.team } : { ...EMPTY_SCOPE });
  }, [player, legacy.stats, legacy.loading, scope]);

  const activeScope = scope || EMPTY_SCOPE;
  const sportName = (id) => sports.find((s) => s.id === id)?.name || "";
  const scopedStats = useMemo(
    () => applyScope(legacy.stats, activeScope, sportName),
    [legacy.stats, activeScope, sports]
  );

  const scopedRanks = !activeScope.team || activeScope.team === player?.team ? ranks : {};

  if (!isApproved) return <MemberNotice status={status} />;
  if (notFound) {
    return (
      <NotFoundBlock
        title="Player not in the yearbook"
        message="That athlete isn't in the club archive yet. Browse the full record to find them."
      />
    );
  }
  if (!player) return <LoadingBlock label="Opening yearbook page" />;
  if (player.merged_into) {
    return <Navigate to={`/players/${player.merged_into}`} replace />;
  }

  const team = teams.find((t) => t.id === player.team);
  const sport = sports.find((s) => s.id === player.sport);
  const approvedTags = legacy.tags.filter((tag) => tag.status === "approved");
  const photos = playerPhotos(player, legacy.tags, legacy.media);
  const latestStat = legacy.stats.find((stat) => stat.metrics);
  const teamLabel = teamDisplayName(team, sponsors);
  const nextEvent = nextEventFor(events || [], player.team);
  const seasons = seasonsPlayed(legacy.stats, player.seasons_played);

  const email = String(user?.email || "").toLowerCase();
  const myOwnership = legacy.ownerships.find(
    (row) => String(row.owner_email || "").toLowerCase() === email
  );
  const isOwner =
    isAdmin ||
    access.is_owner ||
    access.is_staff ||
    myOwnership?.status === "approved";
  const canSeePii = access.can_see_pii || isAdmin || isCoach;
  const isStaff = access.is_staff || isAdmin || isCoach;

  if (!profileVisible(player, { isStaff, isOwner })) {
    return (
      <NotFoundBlock
        title="This page is private"
        message="This family has kept the player profile private. Coaches and linked owners can still open it."
      />
    );
  }

  const showPhotos = photosAllowed(player, { isStaff, isOwner });
  const showCards = tradingCardsAllowed(player, { isStaff, isOwner });
  const showManage = Boolean(isOwner || isAdmin || myOwnership);

  const activity = playerActivity(
    { tags: legacy.tags, milestones: legacy.milestones, cards: legacy.cards, player, stats: legacy.stats },
    10
  );

  const reloadPlayer = () => {
    base44.entities.Player.get(playerId).then(setPlayer).catch(() => {});
    legacy.reload();
  };

  const openStudio = () => {
    setOpenStudioKey((n) => n + 1);
    requestAnimationFrame(() => {
      document.getElementById("trophy-case")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const toggleFavorite = async (tag) => {
    const existing = legacy.favorites.find((f) => f.media === tag.media);
    if (existing) {
      await base44.entities.PlayerFavorite.delete(existing.id);
    } else {
      await base44.entities.PlayerFavorite.create({
        player: player.id,
        media: tag.media,
        media_title: tag.media_title,
        image: tag.image,
        user_email: user?.email || "",
      });
    }
    legacy.reload();
  };

  return (
    <div>
      <YearbookHero
        player={player}
        team={team}
        sport={sport}
        seasons={seasons}
        showManage={showManage}
        onManage={() => setManageOpen(true)}
        onAddPhoto={isOwner ? () => setPhotoOpen(true) : undefined}
      />

      <FeaturedStats player={player} stats={scopedStats} />

      <YearbookCardShowcase
        player={player}
        cards={legacy.cards}
        photoTags={approvedTags}
        showCards={showCards}
        showPhotos={showPhotos}
        canAddPhotos={isOwner}
        onAddPhotos={() => setBulkOpen(true)}
        onOpenStudio={isOwner ? openStudio : undefined}
        onReload={legacy.reload}
        stats={legacy.stats}
      />

      <YearbookTeamStrip
        player={player}
        team={team}
        nextEvent={nextEvent}
        teamLabel={teamLabel}
      />

      {/* Season story chapter */}
      <section className="border-b border-border bg-background">
        <div className="shell py-10 sm:py-14">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              The story
            </p>
            <h2 className="display mt-2 text-3xl leading-none sm:text-4xl">
              Season by season
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Varsity lines, coach memories, and the timeline that makes {firstName(player.name)}{" "}
              feel like more than a roster row.
            </p>
          </div>
          <div className="mt-10">
            <PlayerStory
              player={player}
              team={team}
              sport={sport}
              stats={legacy.stats}
              milestones={legacy.milestones}
              ranks={scopedRanks}
              scope={activeScope}
              onScope={setScope}
              sportName={sportName}
              teamName={(id) => teams.find((t) => t.id === id)?.name || ""}
              canSeeDocuments={canSeePii}
            />
          </div>

          <div className="mt-12">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Lately
            </p>
            <h3 className="display mt-2 text-2xl">What&apos;s been happening</h3>
            <div className="mt-5">
              <ActivityFeed
                events={activity}
                empty={`Quiet season so far — when photos, cards, or milestones land for ${firstName(player.name)}, they'll show up here.`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full photo wall (beyond the strip) */}
      {showPhotos ? (
        <section className="border-b border-border bg-secondary/20">
          <div className="shell py-10 sm:py-14">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Photo wall
                </p>
                <h2 className="display mt-2 text-3xl leading-none">The full collection</h2>
              </div>
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  Add photos
                </button>
              ) : null}
            </div>
            <PlayerCollection
              tags={approvedTags}
              favorites={legacy.favorites}
              onToggleFavorite={toggleFavorite}
            />
          </div>
        </section>
      ) : null}

      {/* Trophy case */}
      {showCards ? (
        <section id="trophy-case" className="scroll-mt-24 border-b border-border bg-background">
          <div className="shell py-10 sm:py-14">
            <PlayerCards
              cards={legacy.cards}
              player={player}
              teamLabel={teamLabel}
              sport={sport}
              photos={photos}
              latestStat={latestStat}
              liveStats={latestStat ? statLine(latestStat.metrics) : ""}
              stats={legacy.stats}
              milestones={legacy.milestones}
              milestoneRules={milestoneRules}
              onReload={legacy.reload}
              openStudioKey={openStudioKey}
              canPress={Boolean(isOwner || isStaff)}
            />
          </div>
        </section>
      ) : null}

      {/* Subtle footer manage for owners/coaches */}
      {showManage ? (
        <footer className="bg-secondary/30">
          <div className="shell flex flex-wrap items-center justify-between gap-3 py-6">
            <p className="text-sm text-muted-foreground">
              Family access, recruiting, and edit tools live off the keepsake page.
            </p>
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/70 transition-colors hover:text-accent"
            >
              Manage profile / family access
            </button>
          </div>
        </footer>
      ) : null}

      <ManageProfileSheet
        open={manageOpen}
        onOpenChange={setManageOpen}
        player={player}
        team={team}
        ownerships={legacy.ownerships}
        isAdmin={isAdmin}
        isOwner={isOwner}
        canManageLifecycle={isAdmin || isCoach}
        canSeeContacts={canSeePii}
        onChanged={reloadPlayer}
        onEditRecruiting={() => {
          setManageOpen(false);
          setEditOpen(true);
        }}
        onEditFeaturedStats={() => {
          setManageOpen(false);
          if (isAdmin) setFavoriteOpen(true);
          else setEditOpen(true);
        }}
        onAddPhotos={() => {
          setManageOpen(false);
          setBulkOpen(true);
        }}
        onOpenStudio={() => {
          setManageOpen(false);
          openStudio();
        }}
      />

      <FavoriteStatsDialog
        open={favoriteOpen}
        onOpenChange={setFavoriteOpen}
        player={player}
        stats={legacy.stats}
        onSaved={() => base44.entities.Player.get(playerId).then(setPlayer)}
      />

      <ProfilePhotoDialog
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        player={player}
        onSaved={reloadPlayer}
      />

      <BulkPhotoDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        player={player}
        onSaved={reloadPlayer}
      />

      <RecruitingEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        player={player}
        photos={photos}
        onSaved={(updated) => {
          if (updated) setPlayer(updated);
          legacy.reload();
        }}
      />
    </div>
  );
}
