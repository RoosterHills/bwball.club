/**
 * Club-wide timestamps for Big Walnut, Ohio.
 * Always render in America/New_York so join requests and audit logs match
 * Ohio time even when a device or browser reports UTC.
 */

export const CLUB_TIME_ZONE = "America/New_York";

const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const withZone = (options = {}) => ({
  timeZone: CLUB_TIME_ZONE,
  ...options,
});

/** e.g. Dec 15, 7:56 PM */
export const fmtClubDateTime = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleString("en-US", withZone({
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }));
};

/** e.g. Dec 15, 2026, 7:56 PM EST */
export const fmtClubDateTimeLong = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleString("en-US", withZone({
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }));
};

/** e.g. Dec 15 */
export const fmtClubDate = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleDateString("en-US", withZone({
    month: "short",
    day: "numeric",
  }));
};

/** e.g. Mon, Dec 15, 2026 */
export const fmtClubDateFull = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleDateString("en-US", withZone({
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }));
};

/** e.g. 7:56 PM */
export const fmtClubTime = (value) => {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleTimeString("en-US", withZone({
    hour: "numeric",
    minute: "2-digit",
  }));
};

/** Split date + time for audit tables. */
export const fmtClubParts = (value) => {
  const d = toDate(value);
  if (!d) return { date: "—", time: "—" };
  return {
    date: d.toLocaleDateString("en-US", withZone({
      month: "short",
      day: "numeric",
      year: "numeric",
    })),
    time: d.toLocaleTimeString("en-US", withZone({
      hour: "numeric",
      minute: "2-digit",
    })),
  };
};

export { toDate as parseClubDate };
