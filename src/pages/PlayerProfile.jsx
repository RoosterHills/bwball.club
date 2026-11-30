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
import PlayerHero from "@/components/players/PlayerHero";
import PlayerStory from "@/components/players/PlayerStory";
import PlayerCollection from "@/components/players/PlayerCollection";
import PlayerCards from "@/components/players/PlayerCards";
import ClaimDialog from "@/components/players/ClaimDialog";
import FeaturedStats from "@/components/players/FeaturedStats";
import FavoriteStatsDialog from "@/components/players/FavoriteStatsDialog";
import { playerPhotos, statLine } from "@/lib/legacy";
import { computeRanks } from "@/lib/stats";
import { teamDisplayName } from "@/lib/selectors";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "story", label: "The story" },
  { key: "photos", label: "Photo collection" },
  { key: "cards", label: "Trading cards" },
];

export default function PlayerProfile() {
  const { playerId } = useParams();
  const { user } = useAuth();
  const { isAdmin, isApproved, status } = useMembership();
  const { teams, sports, sponsors } = useSiteData();
  const legacy = usePlayerLegacy(playerId);
  const [player, setPlayer] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState("story");
  const [claimOpen, setClaimOpen] = useState(false);
  const [favoriteOpen, setFavoriteOpen] = useState(false);
  const [peerStats, setPeerStats] = useState([]);

  useEffect(() => {
    let alive = true;
    setPlayer(null);
    setNotFound(false);
    base44.entities.Player.get(playerId)
      .then((record) => alive && setPlayer(record))
      .catch(() => alive && setNotFound(true));
    return () => {
      alive = false;
    };
  }, [playerId]);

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

  const myClaim = [...legacy.claims]
    .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
    .find((claim) => claim.claimant_email === user?.email);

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
        claim={myClaim}
        onClaim={() => setClaimOpen(true)}
      />

      <FeaturedStats
        player={player}
        stats={legacy.stats}
        canEdit={isAdmin}
        onEdit={() => setFavoriteOpen(true)}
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

        <div className="mt-6">
          {tab === "story" ? (
            <PlayerStory
              player={player}
              team={team}
              sport={sport}
              stats={legacy.stats}
              milestones={legacy.milestones}
              ranks={ranks}
              teamName={(id) => teams.find((t) => t.id === id)?.name || ""}
            />
          ) : null}

          {tab === "photos" ? (
            <PlayerCollection
              tags={approvedTags}
              favorites={legacy.favorites}
              onToggleFavorite={toggleFavorite}
            />
          ) : null}

          {tab === "cards" ? (
            <PlayerCards
              cards={legacy.cards}
              player={player}
              teamLabel={teamLabel}
              sport={sport}
              photos={photos}
              latestStat={latestStat}
              liveStats={latestStat ? statLine(latestStat.metrics) : ""}
              stats={legacy.stats}
              onReload={legacy.reload}
              canDelete={(card) => isAdmin || card.created_by_id === user?.id}
            />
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

      <ClaimDialog
        open={claimOpen}
        onOpenChange={setClaimOpen}
        player={player}
        onSubmitted={legacy.reload}
      />
    </div>
  );
}