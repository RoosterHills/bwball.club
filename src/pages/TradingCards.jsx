import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useSiteData";
import { useMembership } from "@/hooks/useMembership";
import { useCardDeleteAccess } from "@/hooks/useCardDeleteAccess";
import { tradingCardsAllowed } from "@/lib/playerVisibility";
import CardStarter from "@/components/cards/CardStarter";
import CardTile from "@/components/cards/CardTile";
import CardViewer from "@/components/cards/CardViewer";
import { LoadingBlock } from "@/components/site/Loading";

/**
 * Club trading-card binder — pride ritual entry, not an admin collection browser.
 * Coaches/admins can delete via CardTile when useCardDeleteAccess allows.
 * Honors Player.allow_trading_cards for non-staff viewers.
 */
export default function TradingCards() {
  const { items: cards, loading, reload } = useCollection("TradingCard", "-created_date");
  const { items: players, loading: playersLoading } = useCollection("Player", "name");
  const { isAdmin, isCoach, canCreateKeepsakes } = useMembership();
  const { canDeleteCard } = useCardDeleteAccess();
  const [statsByPlayer, setStatsByPlayer] = useState({});
  const [viewerIndex, setViewerIndex] = useState(null);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());

  const isStaff = isAdmin || isCoach;
  const playersById = useMemo(() => {
    const map = {};
    (players || []).forEach((p) => {
      if (p?.id) map[p.id] = p;
    });
    return map;
  }, [players]);

  const live = useMemo(
    () =>
      cards.filter((card) => {
        if (!card.player || hiddenIds.has(card.id)) return false;
        const player = playersById[card.player];
        // Until players load, keep cards visible for staff; hide for members if unknown
        if (!player) return isStaff || playersLoading;
        return tradingCardsAllowed(player, { isStaff });
      }),
    [cards, hiddenIds, playersById, isStaff, playersLoading]
  );
  const playerKey = live.map((card) => card.player).join(",");

  useEffect(() => {
    const ids = [...new Set(live.map((card) => card.player))].filter(Boolean);
    if (!ids.length) return undefined;
    let alive = true;
    base44.entities.PlayerStat.filter({ player: { $in: ids } }, { sort: "-created_date", limit: 500 })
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
    <div>
      <section className="relative overflow-hidden border-b border-border bg-primary text-primary-foreground">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,hsl(var(--accent)/0.28),transparent_50%)]" />
        <div className="shell relative py-10 sm:py-14">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-accent">
            Trading card studio
          </p>
          <h1 className="display mt-3 max-w-2xl text-4xl leading-[0.9] sm:text-5xl lg:text-[3.4rem]">
            Press an official Big Walnut collector card
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/70">
            The card you&apos;d tape in a locker — gold foil swagger, share to GameChanger, print for
            the fridge. Every press saves to the player yearbook forever.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {canCreateKeepsakes ? (
              <CardStarter label="Press a card" onCreated={reload} />
            ) : null}
            <Link
              to="/players"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/60 transition-colors hover:text-accent"
            >
              Browse athletes
            </Link>
          </div>
          {!canCreateKeepsakes ? (
            <p className="mt-5 text-[11px] text-primary-foreground/45">
              Supporters can view and share cards — pressing new cards is for families, players, and
              coaches.
            </p>
          ) : null}
          {isAdmin || isCoach ? (
            <p className="mt-5 text-[11px] text-primary-foreground/45">
              Coaches and admins: use the trash on a card to remove mistakes from the archive.
            </p>
          ) : null}
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        {loading || playersLoading ? (
          <LoadingBlock label="Opening the binder" />
        ) : live.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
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
          <div className="bg-secondary/50 px-6 py-14 text-center">
            <p className="display text-2xl leading-tight">No cards pressed yet</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Press the first Big Walnut collector card — the one a kid would tape in a locker and a
              grandparent would share into GameChanger.
            </p>
            {canCreateKeepsakes ? (
              <div className="mt-6 flex justify-center">
                <CardStarter label="Press the first card" onCreated={reload} />
              </div>
            ) : (
              <p className="mx-auto mt-6 max-w-sm text-center text-xs text-muted-foreground">
                When families press the first card, it will show up here for you to cheer and share.
              </p>
            )}
          </div>
        )}
      </div>

      <CardViewer
        cards={live}
        index={viewerIndex ?? 0}
        open={viewerIndex !== null}
        onOpenChange={(open) => {
          if (!open) setViewerIndex(null);
        }}
        onIndexChange={setViewerIndex}
        statsFor={statsFor}
        canDelete={viewerIndex !== null ? canDeleteCard(live[viewerIndex]) : false}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
