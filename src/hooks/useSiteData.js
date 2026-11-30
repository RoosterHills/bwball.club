import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

// Every component that needs site data or a collection shares one fetch. Without
// this, a single page view fires the same seven lists from several components
// and quickly runs into the per-minute entity limit.
const TTL = 30 * 1000;

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const EMPTY = {
  organization: null,
  teams: [],
  brands: [],
  sports: [],
  sponsors: [],
  events: [],
  announcements: [],
  loading: true,
};

let siteCache = null;
let siteInFlight = null;
const siteWatchers = new Set();

const fetchSite = async () => {
  const [orgRes, teamRes, brandRes, sportRes, sponsorRes, eventRes, annRes] = await Promise.all([
    base44.entities.Organization.list("-created_date", 1),
    base44.entities.Team.list("-created_date", 100),
    base44.entities.TeamBrand.list("-created_date", 100),
    base44.entities.Sport.list("sort_order", 100),
    base44.entities.Sponsor.list("-created_date", 100),
    base44.entities.Event.list("start", 300),
    base44.entities.Announcement.list("-created_date", 100),
  ]);

  const today = startOfToday();
  return {
    organization: rows(orgRes)[0] || null,
    teams: rows(teamRes)
      .filter((t) => t.active !== false && !t.archived)
      .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0)),
    brands: rows(brandRes).filter((b) => b.active !== false),
    sports: rows(sportRes).filter((s) => s.active !== false),
    sponsors: rows(sponsorRes).filter((s) => s.active !== false),
    events: rows(eventRes),
    announcements: rows(annRes).filter(
      (a) => !a.expiration_date || new Date(a.expiration_date) >= today
    ),
    loading: false,
  };
};

const ensureSite = (force = false) => {
  if (!force && siteCache && Date.now() - siteCache.at < TTL) {
    return Promise.resolve(siteCache.data);
  }
  if (!force && siteInFlight) return siteInFlight;

  const promise = fetchSite()
    .then((data) => {
      siteCache = { data, at: Date.now() };
      siteWatchers.forEach((notify) => notify(data));
      return data;
    })
    .catch(() => siteCache?.data || { ...EMPTY, loading: false })
    .finally(() => {
      if (siteInFlight === promise) siteInFlight = null;
    });

  siteInFlight = promise;
  return promise;
};

export function useSiteData() {
  const [data, setData] = useState(() => siteCache?.data || EMPTY);

  useEffect(() => {
    let alive = true;
    siteWatchers.add(setData);
    ensureSite().then((value) => {
      if (alive) setData(value);
    });
    return () => {
      alive = false;
      siteWatchers.delete(setData);
    };
  }, []);

  const reload = useCallback(async () => {
    const value = await ensureSite(true);
    setData(value);
    return value;
  }, []);

  return { ...data, reload };
}

const collectionCache = new Map();
const collectionInFlight = new Map();
const collectionWatchers = new Map();

const keyFor = (entity, sort) => `${entity}|${sort}`;

const ensureCollection = (entityName, sort, force = false) => {
  const key = keyFor(entityName, sort);
  const cached = collectionCache.get(key);
  if (!force && cached && Date.now() - cached.at < TTL) return Promise.resolve(cached.data);
  if (!force && collectionInFlight.has(key)) return collectionInFlight.get(key);

  const promise = base44.entities[entityName]
    .list(sort, 200)
    .then((res) => {
      const data = rows(res);
      collectionCache.set(key, { data, at: Date.now() });
      collectionWatchers.get(key)?.forEach((notify) => notify(data));
      return data;
    })
    .catch(() => collectionCache.get(key)?.data || [])
    .finally(() => {
      if (collectionInFlight.get(key) === promise) collectionInFlight.delete(key);
    });

  collectionInFlight.set(key, promise);
  return promise;
};

export function useCollection(entityName, sort = "-created_date") {
  const key = keyFor(entityName, sort);
  const cached = collectionCache.get(key);
  const [items, setItems] = useState(cached ? cached.data : []);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let alive = true;
    const notify = (data) => {
      if (!alive) return;
      setItems(data);
      setLoading(false);
    };

    if (!collectionWatchers.has(key)) collectionWatchers.set(key, new Set());
    collectionWatchers.get(key).add(notify);

    const entry = collectionCache.get(key);
    if (entry) {
      setItems(entry.data);
      setLoading(false);
    } else {
      // Never show the previous collection's rows while a new one loads.
      setItems([]);
      setLoading(true);
    }

    ensureCollection(entityName, sort).then((data) => {
      if (alive) {
        setItems(data);
        setLoading(false);
      }
    });

    return () => {
      alive = false;
      collectionWatchers.get(key)?.delete(notify);
    };
  }, [key, entityName, sort]);

  const reload = useCallback(async () => {
    const data = await ensureCollection(entityName, sort, true);
    setItems(data);
    setLoading(false);
    return data;
  }, [entityName, sort]);

  return { items, loading, reload };
}

export { rows };