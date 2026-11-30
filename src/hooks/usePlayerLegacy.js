import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const EMPTY = {
  tags: [],
  milestones: [],
  stats: [],
  cards: [],
  favorites: [],
  claims: [],
  media: [],
  loading: true,
};

// Everything that belongs to one player's legacy record.
export function usePlayerLegacy(playerId) {
  const [data, setData] = useState(EMPTY);

  const load = useCallback(async () => {
    if (!playerId) return;
    setData((d) => ({ ...d, loading: true }));
    const byPlayer = (entity) => base44.entities[entity].filter({ player: playerId });

    try {
      const [tags, milestones, stats, cards, favorites, claims, media] = await Promise.all([
        byPlayer("PlayerPhotoTag"),
        byPlayer("PlayerMilestone"),
        byPlayer("PlayerStat"),
        byPlayer("TradingCard"),
        byPlayer("PlayerFavorite"),
        byPlayer("PlayerClaim"),
        base44.entities.MediaAsset.list("sort_order", 300),
      ]);

      setData({
        tags,
        milestones: milestones.sort(
          (a, b) => new Date(b.milestone_date || 0) - new Date(a.milestone_date || 0)
        ),
        stats,
        cards: cards.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)),
        favorites,
        claims,
        media,
        loading: false,
      });
    } catch {
      setData((d) => ({ ...d, loading: false }));
    }
  }, [playerId]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...data, reload: load };
}