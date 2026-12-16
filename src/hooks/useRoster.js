import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { isCurrentRoster } from "@/lib/playerStatus";

// The roster already exists on the team record, so the uploader never asks
// anyone to type a player name.
export function useRoster(teamId) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!teamId) {
      setPlayers([]);
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    base44.entities.Player.filter({ team: teamId }, { sort: "name", limit: 100 })
      .then((result) => {
        if (!alive) return;
        const rows = Array.isArray(result) ? result : result.items || [];
        setPlayers(rows.filter((player) => isCurrentRoster(player)));
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setPlayers([]);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [teamId]);

  return { players, loading };
}