import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useMembership, STATUS_LABELS } from "@/hooks/useMembership";
import { useSiteData, useCollection } from "@/hooks/useSiteData";
import { useFollows } from "@/hooks/useFollows";
import { usePlayerLegacy } from "@/hooks/usePlayerLegacy";
import { LoadingBlock } from "@/components/site/Loading";
import KidSpotlight from "@/components/family/KidSpotlight";
import KidNextUp from "@/components/family/KidNextUp";
import KidMemories from "@/components/family/KidMemories";
import CoachToolsBar from "@/components/family/CoachToolsBar";
import FamilyEmptyHome from "@/components/family/FamilyEmptyHome";
import TeamSupporterSpotlight from "@/components/family/TeamSupporterSpotlight";
import BulkPhotoDialog from "@/components/players/BulkPhotoDialog";
import CardShareDialog from "@/components/cards/CardShareDialog";
import { nextEventFor, eventsInWindow, teamShortName } from "@/lib/selectors";
import { filterVisiblePlayers, tradingCardsAllowed } from "@/lib/playerVisibility";
import { inCareerOrder } from "@/lib/cardCollection";
import { TeamFormNotices } from "@/components/forms/TeamFormNotices";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const STORAGE_KEY = "bwball.family.activeKid";

const uniqueById = (rows = []) => {
  const seen = new Set();
  return rows.filter((row) => {
    if (!row?.id || seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
};

export default function Dashboard() {
  const {
    user,
    isAdmin,
    isCoach,
    canInvite,
    isApproved,
    canCreateKeepsakes,
    status,
    linkedTeams,
  } = useMembership();
  const { teams, sports, events, loading } = useSiteData();
  const { items: players } = useCollection("Player", "sort_order");
  const { items: mediaAssets } = useCollection("MediaAsset", "-created_date");
  const { items: allCards } = useCollection("TradingCard", "-created_date");
  const { followedPlayerIds, followedTeamIds } = useFollows();
  const [privacyAthletes, setPrivacyAthletes] = useState([]);
  const [ownedIds, setOwnedIds] = useState(() => new Set());
  const [selectedId, setSelectedId] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const cardNodes = useRef(new Map());

  useEffect(() => {
    let alive = true;
    if (!isApproved || !user?.email) {
      setPrivacyAthletes([]);
      setOwnedIds(new Set());
      return undefined;
    }
    const email = String(user.email).toLowerCase();
    Promise.all([
      base44.functions.invoke("playerPrivacy", { action: "my_athletes" }).catch(() => null),
      base44.entities.PlayerOwnership.filter({ owner_email: email }).catch(() => []),
    ]).then(([privacyRes, ownershipRows]) => {
      if (!alive) return;
      setPrivacyAthletes(Array.isArray(privacyRes?.data?.athletes) ? privacyRes.data.athletes : []);
      const approved = (Array.isArray(ownershipRows) ? ownershipRows : []).filter(
        (row) => row.status === "approved"
      );
      setOwnedIds(new Set(approved.map((row) => String(row.player))));
    });
    return () => {
      alive = false;
    };
  }, [isApproved, user?.email]);

  const visiblePlayers = useMemo(
    () => filterVisiblePlayers(players, { isStaff: isAdmin || isCoach }),
    [players, isAdmin, isCoach]
  );

  const followedPlayers = useMemo(
    () =>
      followedPlayerIds
        .map((id) => visiblePlayers.find((player) => player.id === id))
        .filter(Boolean),
    [followedPlayerIds, visiblePlayers]
  );

  // Family kids: ownership first, then privacy athletes for non-staff,
  // then followed (grandparents/fans). Coaches with huge team rosters
  // don't get the whole roster dumped into the kid switcher.
  const kids = useMemo(() => {
    const owned = privacyAthletes.filter((a) => ownedIds.has(String(a.id)));
    let primary = [];
    if (owned.length) {
      primary = owned;
    } else if (!isCoach && !isAdmin && canCreateKeepsakes) {
      // Parents/guardians linked by email — full privacy athlete list
      primary = privacyAthletes;
    } else if (!isCoach && !isAdmin) {
      // Fans/supporters: never dump a whole linked team roster into the kid switcher
      primary = [];
    } else if (privacyAthletes.length > 0 && privacyAthletes.length <= 3) {
      primary = privacyAthletes;
    }
    return uniqueById([...primary, ...followedPlayers]);
  }, [privacyAthletes, ownedIds, followedPlayers, isCoach, isAdmin, canCreateKeepsakes]);

  // Supported teams: follows + linked_teams from join approval (fan path)
  const supportedTeams = useMemo(() => {
    const ids = new Set([
      ...followedTeamIds.map(String),
      ...(Array.isArray(linkedTeams) ? linkedTeams.map(String) : []),
    ]);
    ids.delete("program");
    return teams.filter((t) => ids.has(String(t.id)));
  }, [teams, followedTeamIds, linkedTeams]);

  const spotlightTeam = supportedTeams[0] || null;

  useEffect(() => {
    if (!kids.length) {
      setSelectedId(null);
      return;
    }
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved && kids.some((k) => k.id === saved)) {
      setSelectedId(saved);
      return;
    }
    setSelectedId((cur) => (cur && kids.some((k) => k.id === cur) ? cur : kids[0].id));
  }, [kids]);

  const selectKid = useCallback((id) => {
    setSelectedId(id);
    sessionStorage.setItem(STORAGE_KEY, id);
  }, []);

  const selected = kids.find((k) => k.id === selectedId) || kids[0] || null;
  const legacy = usePlayerLegacy(selected?.id);

  const team = teams.find((t) => t.id === selected?.team);
  const sportName = sports.find((s) => s.id === (selected?.sport || team?.sport))?.name || "";
  const nextEvent = selected?.team ? nextEventFor(events, selected.team) : null;
  const week = selected?.team
    ? eventsInWindow(
        events.filter((e) => e.team === selected.team),
        7
      )
    : [];

  const supporterSportName = sports.find((s) => s.id === spotlightTeam?.sport)?.name || "";
  const supporterNext = spotlightTeam ? nextEventFor(events, spotlightTeam.id) : null;
  const supporterWeek = spotlightTeam
    ? eventsInWindow(
        events.filter((e) => e.team === spotlightTeam.id),
        7
      )
    : [];

  const supporterPhotos = useMemo(() => {
    if (!spotlightTeam) return [];
    return (mediaAssets || [])
      .filter(
        (m) =>
          String(m.team || "") === String(spotlightTeam.id) &&
          m.image &&
          (m.privacy === "public" || m.privacy === "members" || !m.privacy)
      )
      .slice(0, 8);
  }, [mediaAssets, spotlightTeam]);

  const supporterCards = useMemo(() => {
    if (!spotlightTeam) return [];
    const rosterIds = new Set(
      visiblePlayers
        .filter(
          (p) =>
            String(p.team || "") === String(spotlightTeam.id) &&
            tradingCardsAllowed(p, { isStaff: false })
        )
        .map((p) => String(p.id))
    );
    return (allCards || [])
      .filter((c) => c.player && rosterIds.has(String(c.player)))
      .slice(0, 8);
  }, [allCards, visiblePlayers, spotlightTeam]);

  const isOwner = Boolean(selected && ownedIds.has(String(selected.id))) || isAdmin;
  const isStaff = isAdmin || isCoach;
  const featuredCard = inCareerOrder(legacy.cards || [])[0] || null;
  const canShare =
    Boolean(featuredCard) && tradingCardsAllowed(selected, { isStaff, isOwner });
  // Add photo only for family owners / coaches — never plain fans
  const canAddPhoto = Boolean(canCreateKeepsakes && (isOwner || isStaff));

  const registerCardNode = useCallback((id, node) => {
    if (node) cardNodes.current.set(id, node);
    else cardNodes.current.delete(id);
  }, []);

  const firstName = (user?.full_name || "").trim().split(" ")[0] || "there";
  const hello = greeting();

  const showSupporterHome = isApproved && !selected && Boolean(spotlightTeam);
  const showEmptyHome = isApproved && !selected && !spotlightTeam;

  if (loading) return <LoadingBlock label="Opening your clubhouse" />;

  return (
    <>
      <CoachToolsBar isAdmin={isAdmin} isCoach={isCoach} canInvite={canInvite} />

      {!isApproved ? (
        <div className="border-b border-accent/30 bg-accent/[0.08]">
          <div className="shell flex flex-wrap items-center justify-between gap-3 py-3.5">
            <p className="text-xs text-foreground/80">
              <ShieldCheck className="mr-2 inline h-3.5 w-3.5 text-accent" />
              Your membership is {STATUS_LABELS[status]?.toLowerCase() || "pending"}. Family home
              unlocks once a coach or admin approves you.
            </p>
            <Link
              to="/membership"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
            >
              My access →
            </Link>
          </div>
        </div>
      ) : null}

      {isApproved ? <TeamFormNotices /> : null}

      {showEmptyHome ? <FamilyEmptyHome firstName={firstName} greeting={hello} /> : null}

      {showSupporterHome ? (
        <TeamSupporterSpotlight
          firstName={firstName}
          greeting={hello}
          team={spotlightTeam}
          sportName={supporterSportName}
          nextEvent={supporterNext}
          thisWeek={supporterWeek}
          photos={supporterPhotos}
          cards={supporterCards}
        />
      ) : null}

      {selected ? (
        <>
          <KidSpotlight
            athletes={kids}
            selected={selected}
            team={team}
            sportName={sportName}
            onSelect={selectKid}
            onShareCard={() => setShareOpen(true)}
            canShareCard={canShare}
            greeting={hello}
            firstName={firstName}
          />

          <KidNextUp event={nextEvent} team={team} thisWeek={week} />

          <KidMemories
            player={selected}
            tags={legacy.tags}
            cards={legacy.cards}
            stats={legacy.stats}
            isOwner={canAddPhoto}
            isStaff={isStaff}
            onAddPhoto={canAddPhoto ? () => setBulkOpen(true) : undefined}
            onShareCard={() => setShareOpen(true)}
            onCardNode={registerCardNode}
          />

          {team || linkedTeams.length ? (
            <section className="bg-secondary/30">
              <div className="shell flex flex-wrap items-center justify-between gap-3 py-5">
                <p className="text-sm text-muted-foreground">
                  {team
                    ? `More from ${teamShortName(team)}`
                    : "Browse the club when you want the full picture."}
                </p>
                <div className="flex flex-wrap gap-3">
                  {team ? (
                    <Link
                      to={team.slug ? `/${String(team.slug).replace(/^\/+/, "")}` : `/teams/${team.id}`}
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent hover:underline"
                    >
                      Team hub
                    </Link>
                  ) : null}
                  <Link
                    to="/schedule"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
                  >
                    Schedule
                  </Link>
                  <Link
                    to="/gallery"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-accent"
                  >
                    Gallery
                  </Link>
                </div>
              </div>
            </section>
          ) : null}
        </>
      ) : null}

      <BulkPhotoDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        player={selected}
        onSaved={() => legacy.reload()}
      />

      <CardShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        card={featuredCard}
        getNode={() => (featuredCard ? cardNodes.current.get(featuredCard.id) : null)}
      />
    </>
  );
}
