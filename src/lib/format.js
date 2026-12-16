import { differenceInCalendarDays } from "date-fns";
import {
  CLUB_TIME_ZONE,
  fmtClubDate,
  fmtClubDateFull,
  fmtClubDateTime,
  fmtClubTime,
  parseClubDate,
} from "./dateTime";

const toDate = parseClubDate;

const withZone = (options = {}) => ({
  timeZone: CLUB_TIME_ZONE,
  ...options,
});

export const fmtTime = (v) => fmtClubTime(v);

export const fmtDay = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString("en-US", withZone({ weekday: "short" }))
    : "";
};

export const fmtDate = (v) => fmtClubDate(v);

export const fmtLongDate = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString("en-US", withZone({
        weekday: "long",
        month: "short",
        day: "numeric",
      }))
    : "";
};

export const fmtMonth = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString("en-US", withZone({ month: "short" })).toUpperCase()
    : "";
};

export const fmtDayNum = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString("en-US", withZone({ day: "numeric" }))
    : "";
};

export const fmtStamp = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString("en-US", withZone({
        month: "short",
        day: "numeric",
        year: "numeric",
      }))
    : "";
};

export const fmtDateTime = (v) => fmtClubDateTime(v);

export const fmtMoney = (v) => {
  if (v === null || v === undefined || v === "") return "";
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return n === 0 ? "Free" : `$${n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)}`;
};

// An event stays "relevant" for a few hours after it starts.
export const isUpcoming = (v) => {
  const d = toDate(v);
  return !!d && d.getTime() >= Date.now() - 3 * 60 * 60 * 1000;
};

export const isToday = (v) => {
  const d = toDate(v);
  if (!d) return false;
  // Compare calendar days in Ohio time, not the browser's local zone.
  const ohioToday = new Date().toLocaleDateString("en-CA", withZone());
  const ohioDay = d.toLocaleDateString("en-CA", withZone());
  return ohioToday === ohioDay;
};

export const daysAway = (v) => {
  const d = toDate(v);
  return d ? differenceInCalendarDays(d, new Date()) : null;
};

export const countdown = (v) => {
  const d = daysAway(v);
  if (d === null) return "";
  if (d < 0) return "Done";
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d < 7) return `In ${d} days`;
  if (d < 14) return "Next week";
  return `In ${Math.round(d / 7)} weeks`;
};

export { CLUB_TIME_ZONE, fmtClubDateFull };
