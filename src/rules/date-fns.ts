import type { OptimizationRule } from "./types.js";

// A small subset for demonstration, typically this would be a comprehensive list
const KNOWN_SAFE_EXPORTS = new Set([
  "add", "addDays", "addHours", "addMinutes", "addMonths", "addSeconds", "addYears",
  "closestTo", "closestIndexTo", "compareAsc", "compareDesc",
  "differenceInDays", "differenceInHours", "differenceInMinutes", "differenceInMonths",
  "differenceInSeconds", "differenceInYears",
  "endOfDay", "endOfMonth", "endOfWeek", "endOfYear",
  "format", "formatDistance", "formatDistanceToNow", "formatISO",
  "isAfter", "isBefore", "isDate", "isEqual", "isFuture", "isPast", "isValid",
  "parse", "parseISO", "startOfDay", "startOfMonth", "startOfWeek", "startOfYear",
  "sub", "subDays", "subHours", "subMinutes", "subMonths", "subSeconds", "subYears",
  "toDate"
]);

export const dateFnsRule: OptimizationRule = {
  packageName: "date-fns",
  matches: (source) => source === "date-fns",
  resolveSubpath: (exportName) => {
    if (!KNOWN_SAFE_EXPORTS.has(exportName)) return null;
    return `date-fns/${exportName}`;
  },
  importStyle: "default",
  excludeExports: ["constants", "locale"],
};
