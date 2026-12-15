import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { useCardDeleteAccess } from "@/hooks/useCardDeleteAccess";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import CardStarter from "@/components/cards/CardStarter";
import CardTile from "@/components/cards/CardTile";
import CardViewer from "@/components/cards/CardViewer";
import { EmptyBlock, LoadingBlock } from "@/components/site/Loading";
import { BTN } from "@/lib/styles";

// The collection is browsed the way a binder is: cards in a grid, each one turning
// over in place, opening full screen to be looked at properly. Nothing here
// navigates away from the card.
export default function TradingCards() {
  const { items: cards, loading, reload } = useCollection("TradingCard", "-created_date");
  const { isAdmin } = useMembership();
  const { canDeleteCard } = useCardDeleteAccess();
  const [statsByPlayer, setStatsByPlayer] = useState({});
  const [viewerIndex, setViewerIndex] = useState(null);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());

  const live = useMemo(
    () => cards.filter((card) => card.player && !hiddenIds.has(card.id)),
    [cards, hiddenIds]
  );
  const playerKey = live.map((card) => card.player).join(",");

  // The back of every card reads the athlete's vault rows, so a corrected statistic
  // shows up on cards already in the binder.
  useEffect(() => {
    const ids = [...new Set(live.map((card) => card.player))].filter(Boolean);
    if (!ids.length) return undefined;
    let alive = true;
    base44.entities.PlayerStat
      .filter({ player: { $in: ids } }, { sort: "-created_date", limit: 500 })
      .then((page) => {
        const rows = Array.isArray(page) ? page : page.items || [];
        const map = {};
        rows.forEach((row) => {
          if (!row.player) return;
          if (!map[row.player]) map[row.player] = [];
          map[row.player].push(row);
        });
        if (alive) setStatsByPlayer(map);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [playerKey]);

  const statsFor = (card) => statsByPlayer[card?.player] || [];

  const handleDeleted = (card) => {
    setHiddenIds((cur) => new Set([...cur, card.id]));
    if (viewerIndex !== null) {
      const nextLive = live.filter((c) => c.id !== card.id);
      if (!nextLive.length) setViewerIndex(null);
      else if (viewerIndex >= nextLive.length) setViewerIndex(nextLive.length - 1);
    }
    reload?.();
  };

  return (
    <div className="shell py-8 sm:py-10">
      <AdminBreadcrumbs items={[{ label: "My club", to: "/dashboard" }, { label: "Trading cards" }]} />

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-accent">Club archive</p>
          <h1 className="display mt-2 text-4xl leading-none sm:text-5xl">Trading cards</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Tap a card to turn it over. The front is the player; the back is every season, the
            career line, the achievements and the timeline. Hold a card to open it full screen.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CardStarter onCreated={reload} />
          {isAdmin ? (
            <Link to="/players" className={BTN.ghost}>
              Player records
            </Link>
          ) : null}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading cards" />
      ) : live.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {live.map((card, index) => (
            <CardTile
              key={card.id}
              card={card}
              stats={statsFor(card)}
              onOpen={() => setViewerIndex(index)}
              canDelete={canDeleteCard(card)}
              onDeleted={handleDeleted}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyBlock>
            No cards yet. Choose a player above and the coach will build the first one.
          </EmptyBlock>
        </div>
      )}

      <CardViewer
        cards={live}
        index={viewerIndex ?? 0}
        open={viewerIndex !== null}
        onOpenChange={(open) => {
          if (!open) setViewerIndex(null);
        }}
        onIndexChange={setViewerIndex}
        statsFor={statsFor}
      />
    </div>
  );
}
