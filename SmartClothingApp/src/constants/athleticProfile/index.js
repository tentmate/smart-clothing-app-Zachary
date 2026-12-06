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

/** Metrics asked of every athlete, whatever their sport. Empty for now: the survey asks only
 *  the selected sport's metrics. Height, weight, date of birth and gender are not metrics:
 *  the existing profile already collects them. */
export const COMMON_METRICS = [];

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

export { normalizeMetricValue, parseClockTime, isClockTime } from "./normalize";

export {
  toSportId,
  answerUnit,
  toFormAnswers,
  applyMetricAnswers,
  describeMetricError,
  formatSavedMetric,
} from "./survey";
