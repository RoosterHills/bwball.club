import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

const TTL = 30 * 1000;
const EMPTY = { players: [], teams: [], loading: true };

let cache = null;
let inFlight = null;
const listeners = new Set();

const fetchFollows = async (email) => {
  const [players, teams] = await Promise.all([
    base44.entities.PlayerFollow.filter({ user_email: email }),
    base44.entities.TeamFollow.filter({ user_email: email }),
  ]);
  return { email, players, teams, at: Date.now() };
};

const ensure = (email, force = false) => {
  if (!force && cache && cache.email === email && Date.now() - cache.at < TTL) {
    return Promise.resolve(cache);
  }
  if (!force && inFlight && inFlight.email === email) return inFlight.promise;

  const promise = fetchFollows(email).then((data) => {
    cache = data;
    listeners.forEach((notify) => notify(data));
    return data;
  });

  inFlight = { email, promise };
  const clear = () => {
    if (inFlight && inFlight.promise === promise) inFlight = null;
  };
  promise.then(clear, clear);
  return promise;
};

// One member's followed athletes and teams, shared by every card and strip so a
// page view never fetches the same follow lists twice.
export function useFollows() {
  const { user } = useAuth();
  const email = String(user?.email || "").toLowerCase();
  const [state, setState] = useState(() =>
    cache && cache.email === email
      ? { players: cache.players, teams: cache.teams, loading: false }
      : EMPTY
  );

  useEffect(() => {
    if (!email) {
      setState({ players: [], teams: [], loading: false });
      return;
    }

    let alive = true;
    const notify = (data) => {
      if (!alive || data.email !== email) return;
      setState({ players: data.players, teams: data.teams, loading: false });
    };

    listeners.add(notify);
    if (cache && cache.email === email) notify(cache);
    ensure(email).catch(() => alive && setState((current) => ({ ...current, loading: false })));

    return () => {
      alive = false;
      listeners.delete(notify);
    };
  }, [email]);

  const refresh = useCallback(() => {
    if (!email) return Promise.resolve(null);
    return ensure(email, true).catch(() => null);
  }, [email]);

  return {
    ...state,
    refresh,
    followedPlayerIds: state.players.map((row) => row.player).filter(Boolean),
    followedTeamIds: state.teams.map((row) => row.team).filter(Boolean),
  };
}