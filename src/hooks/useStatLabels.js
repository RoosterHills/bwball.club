import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { applyStatLabelOverrides } from "@/lib/stats";

// The club's own statistic names, loaded once and shared by every page. Any
// component that renders a stat label re-renders when this resolves.
let cache = null;
let pending = null;
const listeners = new Set();

const load = (force = false) => {
  if (force) cache = null;
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = base44.entities.StatLabel.list("-created_date", 500)
      .then((rows) => {
        cache = Array.isArray(rows) ? rows : rows?.items || [];
        return cache;
      })
      .catch(() => {
        cache = [];
        return cache;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
};

export function refreshStatLabels() {
  cache = null;
  listeners.forEach((listener) => listener());
}

export default function useStatLabels() {
  const [rows, setRows] = useState(cache || []);

  useEffect(() => {
    let active = true;
    const apply = () => {
      load().then((data) => {
        if (!active) return;
        applyStatLabelOverrides(data);
        setRows(data);
      });
    };
    listeners.add(apply);
    apply();
    return () => {
      active = false;
      listeners.delete(apply);
    };
  }, []);

  return rows;
}