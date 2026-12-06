/**
 * Athletic profile: supported sports and the metrics the survey asks for each one.
 *
 * Data lives in `metrics.js` (each metric defined once), `sports/` (one file per sport,
 * listing metric IDs) and `unitTypes.js` (value types and unit conversion). This file only
 * looks things up. See docs/athletic-profile.md at the repo root.
 */
import { METRICS, METRIC_CATEGORIES } from "./metrics";
import { SPORTS, SPORT_LIST, SPORT_STATUSES } from "./sports";
import { UNIT_TYPES, NUMERIC_TYPES } from "./unitTypes";

export { METRICS, METRIC_CATEGORIES, SPORTS, SPORT_LIST, SPORT_STATUSES, UNIT_TYPES, NUMERIC_TYPES };

/** Metrics asked of every athlete, whatever their sports. Height, weight, date of birth and
 *  gender are not here: the existing profile already collects them. */
export const COMMON_METRICS = ["dominant_hand"];

export const getSport = (sportId) => SPORTS[sportId] || null;

export const getMetric = (metricId) => METRICS[metricId] || null;

/** Sports in display order. Pass `{ includeComingSoon: true }` to include locked ones. */
export const listSports = ({ includeComingSoon = false } = {}) =>
  SPORT_LIST.filter((sport) => includeComingSoon || sport.status === "enabled");

/**
 * Metric IDs the survey should ask for an athlete who plays `sportIds`: the common metrics,
 * then each sport's metrics in order, each metric once. Unknown sports and deprecated
 * metrics are skipped.
 */
export function getSurveyMetricIds(sportIds = []) {
  const ids = [...COMMON_METRICS];
  sportIds.forEach((sportId) => {
    const sport = getSport(sportId);
    if (sport) ids.push(...sport.metrics);
  });
  return [...new Set(ids)].filter((id) => METRICS[id] && !METRICS[id].deprecated);
}

/** The canonical unit a metric is saved in (null for `number` and `choice`). */
export const getCanonicalUnit = (metricId) => {
  const metric = getMetric(metricId);
  return metric ? UNIT_TYPES[metric.type].canonicalUnit : null;
};

/**
 * Convert an entered value to the metric's canonical unit and check it.
 *
 * @returns {{ ok: true, value: number|string, unit: string|null }
 *          | { ok: false, error: string }}
 */
export function normalizeMetricValue(metricId, enteredValue, enteredUnit) {
  const metric = getMetric(metricId);
  if (!metric) return { ok: false, error: "UNKNOWN_METRIC" };

  if (metric.type === "choice") {
    const valid = metric.options.some((option) => option.value === enteredValue);
    return valid ? { ok: true, value: enteredValue, unit: null } : { ok: false, error: "INVALID_OPTION" };
  }

  const number = Number(enteredValue);
  if (enteredValue === "" || enteredValue === null || !Number.isFinite(number)) {
    return { ok: false, error: "NOT_A_NUMBER" };
  }

  const type = UNIT_TYPES[metric.type];
  let value = number;
  if (type.canonicalUnit && metric.type !== "count") {
    const unit = enteredUnit || metric.inputUnits[0];
    if (!metric.inputUnits.includes(unit)) return { ok: false, error: "INVALID_UNIT" };
    value = number * type.units[unit];
  }
  if (metric.type === "count" && !Number.isInteger(value)) {
    return { ok: false, error: "NOT_A_WHOLE_NUMBER" };
  }
  // Round off floating-point noise from the conversion (e.g. 78 in → 198.12 cm).
  value = Math.round(value * 1e6) / 1e6;

  if (value < metric.min || value > metric.max) return { ok: false, error: "OUT_OF_RANGE" };
  return { ok: true, value, unit: type.canonicalUnit };
}
