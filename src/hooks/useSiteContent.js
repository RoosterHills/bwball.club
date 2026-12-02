import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const rows = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export const DEFAULT_NAV = [
  { label: "Schedule", to: "/schedule" },
  { label: "Enrollment", to: "/enrollment" },
  { label: "GameChanger", to: "/gamechanger" },
  { label: "Volunteer", to: "/volunteer" },
  { label: "Parents", to: "/parents" },
  { label: "Sponsors", to: "/sponsors" },
  { label: "Coaches", to: "/coaches" },
];

const toNav = (item) => ({ label: item.label, to: item.href, external: item.external });

const FALLBACK = { settings: null, headerNav: DEFAULT_NAV, footerNav: [] };
const TTL = 30 * 1000;

// The header and footer both need this, so it is fetched once and shared.
let contentCache = null;
let contentInFlight = null;
const contentWatchers = new Set();

const fetchContent = async () => {
  const [settingsRes, navRes] = await Promise.all([
    base44.entities.SiteSettings.list("-created_date", 1),
    base44.entities.NavItem.list("sort_order", 100),
  ]);

  // An editor can save the same destination twice; the header should never
  // repeat a link, so each href appears once.
  const seen = new Set();
  const items = rows(navRes)
    .filter((n) => n.visible !== false && n.href)
    .filter((n) => {
      if (seen.has(n.href)) return false;
      seen.add(n.href);
      return true;
    });
  // The account link in the header already points at the member area,
  // so a nav item for it would show the same destination twice.
  const header = items.filter(
    (n) => (n.group || "header") === "header" && !["/members", "/login"].includes(n.href)
  );
  const footer = items.filter((n) => n.group === "footer");

  return {
    settings: rows(settingsRes)[0] || null,
    headerNav: header.length ? header.map(toNav) : DEFAULT_NAV,
    footerNav: footer.map(toNav),
  };
};

const ensureContent = () => {
  if (contentCache && Date.now() - contentCache.at < TTL) {
    return Promise.resolve(contentCache.data);
  }
  if (contentInFlight) return contentInFlight;

  const promise = fetchContent()
    .then((data) => {
      contentCache = { data, at: Date.now() };
      contentWatchers.forEach((notify) => notify(data));
      return data;
    })
    .catch(() => contentCache?.data || FALLBACK)
    .finally(() => {
      if (contentInFlight === promise) contentInFlight = null;
    });

  contentInFlight = promise;
  return promise;
};

// Site-wide editable content: homepage copy, footer, contact details, and navigation.
export function useSiteContent() {
  const [data, setData] = useState(() => contentCache?.data || FALLBACK);

  useEffect(() => {
    let alive = true;
    contentWatchers.add(setData);
    ensureContent().then((value) => {
      if (alive) setData(value);
    });
    return () => {
      alive = false;
      contentWatchers.delete(setData);
    };
  }, []);

  return data;
}