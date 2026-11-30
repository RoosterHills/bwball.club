import { useEffect, useState } from "react";

// The perspectives an administrator can preview. Each one has its own home so
// "view as" lands on the surface that perspective would actually open.
export const VIEW_AS = [
  { key: "admin", label: "Admin", home: "/admin" },
  { key: "parent", label: "Parent", home: "/dashboard" },
  { key: "coach", label: "Coach", home: "/coach" },
  { key: "basketball", label: "Basketball family", home: "/basketball" },
  { key: "baseball", label: "Baseball family", home: "/baseball" },
];

const STORAGE_KEY = "bwbc_view_as";
const CHANGE_EVENT = "bwbc:view-as";

export const viewAsOption = (key) => VIEW_AS.find((option) => option.key === key) || VIEW_AS[0];

const read = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || "admin";
  } catch {
    return "admin";
  }
};

export function useViewAs() {
  const [viewAs, setView] = useState(read);

  useEffect(() => {
    const sync = () => setView(read());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setViewAs = (key) => {
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {
      /* private browsing — the preview simply does not persist */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return { viewAs, setViewAs, option: viewAsOption(viewAs) };
}