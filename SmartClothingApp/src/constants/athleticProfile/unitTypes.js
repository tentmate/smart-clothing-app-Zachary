/**
 * Value types for athletic-profile metrics.
 *
 * Every metric in `metrics.js` has one of these types. The type decides which input the
 * survey shows and which units the athlete can enter. Values are always saved in the type's
 * `canonicalUnit`, so the dashboard can compare athletes without converting units.
 *
 * `units` maps each unit the athlete may enter to the factor that converts it to the
 * canonical unit: canonical value = entered value × factor.
 *
 * Adding a unit to an existing type needs no other change. Adding a new type also needs an
 * input component for it in the survey UI.
 */
export const UNIT_TYPES = {
  // Body measurements, jumps and throws.
  length: {
    canonicalUnit: "cm",
    units: { cm: 1, m: 100, in: 2.54, ft: 30.48 },
  },
  // Running distances and training volume.
  distance: {
    canonicalUnit: "m",
    units: { m: 1, km: 1000, yd: 0.9144, mi: 1609.344 },
  },
  mass: {
    canonicalUnit: "kg",
    units: { kg: 1, lb: 0.45359237 },
  },
  duration: {
    canonicalUnit: "s",
    units: { s: 1, ms: 0.001, min: 60 },
  },
  speed: {
    canonicalUnit: "km/h",
    units: { "km/h": 1, mph: 1.609344, "m/s": 3.6 },
  },
  // Whole-number counts such as repetitions.
  count: {
    canonicalUnit: "count",
    units: { count: 1 },
  },
  // A plain number with no unit, such as a test level or score.
  number: {
    canonicalUnit: null,
    units: {},
  },
  // One answer from the metric's `options` list.
  choice: {
    canonicalUnit: null,
    units: {},
  },
};

/** Types whose values are numbers and can be range-checked. */
export const NUMERIC_TYPES = ["length", "distance", "mass", "duration", "speed", "count", "number"];
