import { METRICS } from "./metrics";
import { UNIT_TYPES } from "./unitTypes";

const getMetric = (metricId) => METRICS[metricId] || null;

/** True if a duration was typed as a clock time ("5:30", "1:02:15") rather than a number. */
export const isClockTime = (value) => typeof value === "string" && value.includes(":");

/**
 * Parse "m:ss" or "h:mm:ss" (the last part may have decimals, e.g. "1:58.4") into seconds.
 * Returns null if it isn't a valid time.
 */
export function parseClockTime(text) {
  const parts = text.trim().split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  if (!parts.slice(0, -1).every((p) => /^\d+$/.test(p))) return null;
  if (!/^\d+(\.\d+)?$/.test(parts[parts.length - 1])) return null;

  const numbers = parts.map(Number);
  // Every part after the first is minutes or seconds, so it must be under 60.
  if (numbers.slice(1).some((n) => n >= 60)) return null;
  return numbers.reduce((total, n) => total * 60 + n, 0);
}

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

  // Durations can also be typed as a clock time; the chosen unit doesn't apply then.
  if (metric.type === "duration" && isClockTime(enteredValue)) {
    const seconds = parseClockTime(enteredValue);
    if (seconds === null) return { ok: false, error: "INVALID_TIME" };
    const value = Math.round(seconds * 1e6) / 1e6;
    if (value < metric.min || value > metric.max) return { ok: false, error: "OUT_OF_RANGE" };
    return { ok: true, value, unit: UNIT_TYPES.duration.canonicalUnit };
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
