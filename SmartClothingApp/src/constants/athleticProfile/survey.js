/**
 * Helpers for the athletic-profile survey (DataCollectModal).
 *
 * Saved answers live on the athlete's user document as a map keyed by metric ID:
 *
 *   Users/{uid}.athleticMetrics = {
 *     wingspan: { value: 198.12, unit: "cm", enteredValue: 78, enteredUnit: "in",
 *                 source: "self_reported", updatedAt: "2026-12-05T20:00:00.000Z" },
 *     ...
 *   }
 *
 * `value` is in the metric's canonical unit; `enteredValue` / `enteredUnit` are what the
 * athlete typed, so the form can show it back to them unchanged. A duration typed as a clock
 * time is saved as the text, e.g. `enteredValue: "5:30"`, with `enteredUnit: null`.
 *
 * In the form, each answer is `{ value: string, unit?: string }`, where an empty string
 * means "not answered".
 */
import { METRICS } from "./metrics";
import { SPORTS } from "./sports";
import { UNIT_TYPES } from "./unitTypes";
import { normalizeMetricValue, isClockTime } from "./normalize";

/**
 * Turn a saved `sports` value into a sport ID. Accepts a sport ID, a label ("Track & Field")
 * or the values the older Sports dropdown saved ("american football"). Returns null for
 * anything else, including "No Data" and "N/A".
 */
export function toSportId(value) {
  if (typeof value !== "string") return null;
  if (SPORTS[value]) return value;
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return SPORTS[slug] ? slug : null;
}

/** The unit an answer is in: the one chosen, else the metric's default. */
export function answerUnit(metricId, answer = {}) {
  const metric = METRICS[metricId];
  if (!metric || !metric.inputUnits) return null;
  return metric.inputUnits.includes(answer.unit) ? answer.unit : metric.inputUnits[0];
}

/** Form answers from a saved `athleticMetrics` map. */
export function toFormAnswers(athleticMetrics) {
  const answers = {};
  if (!athleticMetrics || typeof athleticMetrics !== "object") return answers;
  Object.entries(athleticMetrics).forEach(([metricId, entry]) => {
    const metric = METRICS[metricId];
    if (!metric || !entry || entry.enteredValue === undefined || entry.enteredValue === null) return;
    answers[metricId] = { value: String(entry.enteredValue) };
    if (metric.inputUnits) answers[metricId].unit = answerUnit(metricId, { unit: entry.enteredUnit });
  });
  return answers;
}

/**
 * Apply the form's answers for `metricIds` to the saved map.
 *
 * - Metrics not in `metricIds` are left as they are, so answers given for another sport
 *   are kept.
 * - An emptied answer removes the saved value.
 * - An unchanged answer keeps its original `updatedAt`.
 *
 * @returns {{ ok: boolean, athleticMetrics: object, errors: Object<string, string> }}
 *          `errors` maps metric IDs to normalizeMetricValue error codes.
 */
export function applyMetricAnswers(existing, answers, metricIds, updatedAt) {
  const saved = existing && typeof existing === "object" ? existing : {};
  const next = { ...saved };
  const errors = {};

  metricIds.forEach((metricId) => {
    const metric = METRICS[metricId];
    const answer = answers && answers[metricId];
    if (!metric || !answer || answer.value === undefined) return;

    const raw = typeof answer.value === "string" ? answer.value.trim() : answer.value;
    if (raw === "" || raw === null) {
      delete next[metricId];
      return;
    }

    const unit = answerUnit(metricId, answer);
    const result = normalizeMetricValue(metricId, raw, unit);
    if (!result.ok) {
      errors[metricId] = result.error;
      return;
    }

    const clock = metric.type === "duration" && isClockTime(raw);
    const enteredValue = metric.type === "choice" || clock ? raw : Number(raw);
    const enteredUnit = clock ? null : metric.inputUnits ? unit : result.unit;
    const previous = saved[metricId];
    if (previous && previous.enteredValue === enteredValue && previous.enteredUnit === enteredUnit) {
      return;
    }
    next[metricId] = {
      value: result.value,
      unit: result.unit,
      enteredValue,
      enteredUnit,
      source: "self_reported",
      updatedAt,
    };
  });

  return { ok: Object.keys(errors).length === 0, athleticMetrics: next, errors };
}

const round2 = (n) => String(Math.round(n * 100) / 100);

/** A short message for a normalizeMetricValue error code, in the athlete's chosen unit. */
export function describeMetricError(metricId, code, unit) {
  const metric = METRICS[metricId];
  switch (code) {
    case "OUT_OF_RANGE": {
      if (!metric) break;
      if (metric.inputUnits) {
        const chosen = metric.inputUnits.includes(unit) ? unit : metric.inputUnits[0];
        const factor = UNIT_TYPES[metric.type].units[chosen];
        return `Enter a value between ${round2(metric.min / factor)} and ${round2(metric.max / factor)} ${chosen}.`;
      }
      return `Enter a value between ${metric.min} and ${metric.max}.`;
    }
    case "NOT_A_NUMBER":
      return metric && metric.type === "duration" ? "Enter a number or a time like 5:30." : "Enter a number.";
    case "INVALID_TIME":
      return "Enter a time like 5:30 (or 1:02:15 with hours).";
    case "NOT_A_WHOLE_NUMBER":
      return "Enter a whole number.";
    case "INVALID_UNIT":
      return "Choose a unit.";
    case "INVALID_OPTION":
      return "Choose one of the options.";
    default:
      break;
  }
  return "Check this value.";
}

/** A saved answer as display text, e.g. "78 in" or "Left". */
export function formatSavedMetric(metricId, entry) {
  const metric = METRICS[metricId];
  if (!metric || !entry || entry.enteredValue === undefined || entry.enteredValue === null) return null;
  if (metric.type === "choice") {
    const option = metric.options.find((o) => o.value === entry.enteredValue);
    return option ? option.label : String(entry.enteredValue);
  }
  if (metric.type === "count" || metric.type === "number" || !entry.enteredUnit || isClockTime(entry.enteredValue)) {
    return String(entry.enteredValue);
  }
  return `${entry.enteredValue} ${entry.enteredUnit}`;
}
