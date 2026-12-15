import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useMembership } from "@/hooks/useMembership";
import { usePlayerLegacy } from "@/hooks/usePlayerLegacy";
import { useSiteData } from "@/hooks/useSiteData";
import MemberNotice from "@/components/membership/MemberNotice";
import { LoadingBlock } from "@/components/site/Loading";
import NotFoundBlock from "@/components/site/NotFoundBlock";
import PlayerHero from "@/components/players/PlayerHero";
import ProfilePhotoDialog from "@/components/players/ProfilePhotoDialog";
import BulkPhotoDialog from "@/components/players/BulkPhotoDialog";
import PlayerStory from "@/components/players/PlayerStory";
import PlayerCollection from "@/components/players/PlayerCollection";
import PlayerCards from "@/components/players/PlayerCards";
import FeaturedStats from "@/components/players/FeaturedStats";
import FavoriteStatsDialog from "@/components/players/FavoriteStatsDialog";
import RecruitingProfile from "@/components/players/RecruitingProfile";
import RecruitingEditDialog from "@/components/players/RecruitingEditDialog";
import PlayerOwners from "@/components/players/PlayerOwners";
import ActivityFeed from "@/components/activity/ActivityFeed";
import { playerPhotos, statLine } from "@/lib/legacy";
import { seasonsPlayed } from "@/lib/career";
import { playerActivity } from "@/lib/activity";
import { computeRanks } from "@/lib/stats";
import { EMPTY_SCOPE, applyScope } from "@/lib/statScope";
import { teamDisplayName } from "@/lib/selectors";
import { photosAllowed, profileVisible, tradingCardsAllowed } from "@/lib/playerVisibility";
import { cn } from "@/lib/utils";
import { BTN } from "@/lib/styles";

const TABS = [
  { key: "story", label: "The story" },
  { key: "recruiting", label: "Recruiting" },
  { key: "photos", label: "Photo collection" },
  { key: "cards", label: "Trophy case" },
];

export default function PlayerProfile() {
  const { playerId } = useParams();
  const { user } = useAuth();
  const { isAdmin, isCoach, isApproved, status } = useMembership();
  const { teams, sports, sponsors } = useSiteData();
  const legacy = usePlayerLegacy(playerId);
  const [player, setPlayer] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [access, setAccess] = useState({
    is_owner: false,
    can_see_pii: false,
    is_staff: false,
  });
  const [tab, setTab] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    return TABS.some((item) => item.key === requested) ? requested : "story";
  });
  const [favoriteOpen, setFavoriteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [peerStats, setPeerStats] = useState([]);
  const [scope, setScope] = useState(null);
  const [milestoneRules, setMilestoneRules] = useState([]);

  // Coach-defined milestone rules, so the trophy case celebrates what this
  // team actually celebrates rather than a club-wide default.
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

  // Team-mates in the same season give every number its context.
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

  // A profile opens on the player's current team; every other level, season and
  // team stays one click away and is never blended in unless asked for.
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

  // Season ranks are read from team-mates, so they only apply to that team.
  const scopedRanks = !activeScope.team || activeScope.team === player?.team ? ranks : {};

  if (!isApproved) return <MemberNotice status={status} />;
  if (notFound) {
    return (
      <NotFoundBlock
        title="Player record not found"
        message="That player record isn't in the club archive. Browse the full record to find it."
      />
    );
  }
  if (!player) return <LoadingBlock label="Opening player record" />;
  // A merged duplicate keeps its old link working by sending it to the primary.
  if (player.merged_into) {
    return <Navigate to={`/players/${player.merged_into}`} replace />;
  }

  const team = teams.find((t) => t.id === player.team);
  const sport = sports.find((s) => s.id === player.sport);
  const approvedTags = legacy.tags.filter((tag) => tag.status === "approved");
  const photos = playerPhotos(player, legacy.tags, legacy.media);
  const latestStat = legacy.stats.find((stat) => stat.metrics);
  const teamLabel = teamDisplayName(team, sponsors);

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
        title="Profile not available"
        message="This family has kept the player profile private. Coaches and linked owners can still open it."
      />
    );
  }

  const showPhotos = photosAllowed(player, { isStaff, isOwner });
  const showCards = tradingCardsAllowed(player, { isStaff, isOwner });

  const activity = playerActivity(
    { tags: legacy.tags, milestones: legacy.milestones, cards: legacy.cards, player, stats: legacy.stats },
    10
  );

  const reloadPlayer = () => {
    base44.entities.Player.get(playerId).then(setPlayer).catch(() => {});
    legacy.reload();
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
      <PlayerHero
        player={player}
        team={team}
        sport={sport}
        photoCount={approvedTags.length}
        cardCount={legacy.cards.length}
        seasons={seasonsPlayed(legacy.stats, player.seasons_played)}
        isOwner={isOwner}
        onAddPhoto={isOwner ? () => setPhotoOpen(true) : undefined}
        ownership={myOwnership}
        onOwnership={() => {
          setTab("story");
          document.getElementById("ownership")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      <FeaturedStats
        player={player}
        stats={scopedStats}
        canEdit={isOwner}
        onEdit={() => (isAdmin ? setFavoriteOpen(true) : setEditOpen(true))}
      />

      <div className="shell py-8 sm:py-10">
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                tab === item.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground/70 hover:border-accent hover:text-accent"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div id="ownership" className="mt-6 scroll-mt-28">
          <PlayerOwners
            player={player}
            ownerships={legacy.ownerships}
            isAdmin={isAdmin}
            onChanged={reloadPlayer}
          />
        </div>

        <div className="mt-6">
          {tab === "story" ? (
            <div className="space-y-8">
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
              <div>
                <h2 className="display border-b border-border pb-3 text-2xl">Athlete activity</h2>
                <div className="mt-4">
                  <ActivityFeed events={activity} empty="No milestones or photos recorded yet." />
                </div>
              </div>
            </div>
          ) : null}

          {tab === "recruiting" ? (
            <div className="space-y-8">
              <RecruitingProfile
                player={player}
                team={team}
                canEdit={isOwner}
                canSeeContacts={canSeePii}
                onEdit={() => setEditOpen(true)}
              />
            </div>
          ) : null}

          {tab === "photos" ? (
            <div className="space-y-5">
              {!showPhotos ? (
                <p className="border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                  This family has turned off public photo sharing for this athlete.
                </p>
              ) : (
                <>
                  {isOwner ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold">Add photos to this collection</p>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          Upload a whole batch at once — each picture joins the collection and the club
                          gallery.
                        </p>
                      </div>
                      <button type="button" onClick={() => setBulkOpen(true)} className={BTN.accent}>
                        <Upload className="h-3.5 w-3.5" /> Add photos
                      </button>
                    </div>
                  ) : null}
                  <PlayerCollection
                    tags={approvedTags}
                    favorites={legacy.favorites}
                    onToggleFavorite={toggleFavorite}
                  />
                </>
              )}
            </div>
          ) : null}

          {tab === "cards" ? (
            showCards ? (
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
              />
            ) : (
              <p className="border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
                Trading cards are turned off for this athlete.
              </p>
            )
          ) : null}
        </div>
      </div>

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