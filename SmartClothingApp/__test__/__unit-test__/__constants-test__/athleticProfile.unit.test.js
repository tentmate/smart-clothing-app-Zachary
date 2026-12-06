/**
 * Checks the athletic-profile configuration (src/constants/athleticProfile).
 *
 * These tests guard contributions: a sport that lists a metric that doesn't exist, a metric
 * with a unit its type doesn't support, or a bad range fails here instead of breaking the
 * survey. They also cover the lookup and unit-conversion helpers.
 *
 * @file athleticProfile.unit.test.js
 */

import fs from "fs";
import path from "path";
import {
  METRICS,
  METRIC_CATEGORIES,
  SPORTS,
  SPORT_LIST,
  SPORT_STATUSES,
  UNIT_TYPES,
  NUMERIC_TYPES,
  COMMON_METRICS,
  listSports,
  getSurveyMetricIds,
  getCanonicalUnit,
  normalizeMetricValue,
} from "../../../src/constants/athleticProfile";

const SNAKE_CASE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;
const SPORTS_DIR = path.join(__dirname, "../../../src/constants/athleticProfile/sports");

describe("metric catalog", () => {
  const entries = Object.entries(METRICS);

  test.each(entries)("%s is well formed", (id, metric) => {
    expect(id).toMatch(SNAKE_CASE);
    expect(typeof metric.label).toBe("string");
    expect(metric.label.length).toBeGreaterThan(0);
    expect(Object.keys(METRIC_CATEGORIES)).toContain(metric.category);
    expect(Object.keys(UNIT_TYPES)).toContain(metric.type);
    expect(typeof metric.help).toBe("string");

    const type = UNIT_TYPES[metric.type];
    if (type.canonicalUnit && metric.type !== "count") {
      expect(Array.isArray(metric.inputUnits)).toBe(true);
      expect(metric.inputUnits.length).toBeGreaterThan(0);
      metric.inputUnits.forEach((unit) => expect(Object.keys(type.units)).toContain(unit));
      expect(new Set(metric.inputUnits).size).toBe(metric.inputUnits.length);
    } else {
      expect(metric.inputUnits).toBeUndefined();
    }

    if (NUMERIC_TYPES.includes(metric.type)) {
      expect(typeof metric.min).toBe("number");
      expect(typeof metric.max).toBe("number");
      expect(metric.min).toBeLessThan(metric.max);
      if (metric.step !== undefined) expect(metric.step).toBeGreaterThan(0);
    }

    if (metric.type === "choice") {
      expect(metric.options.length).toBeGreaterThan(1);
      const values = metric.options.map((option) => option.value);
      expect(new Set(values).size).toBe(values.length);
    } else {
      expect(metric.options).toBeUndefined();
    }
  });

  test("every unit type has a factor of 1 for its canonical unit", () => {
    Object.values(UNIT_TYPES).forEach((type) => {
      if (type.canonicalUnit && Object.keys(type.units).length) {
        expect(type.units[type.canonicalUnit]).toBe(1);
      }
    });
  });

  test("common metrics exist", () => {
    COMMON_METRICS.forEach((id) => expect(METRICS[id]).toBeDefined());
  });
});

describe("sport registry", () => {
  test.each(SPORT_LIST.map((sport) => [sport.id, sport]))("%s is well formed", (id, sport) => {
    expect(id).toMatch(SNAKE_CASE);
    expect(typeof sport.label).toBe("string");
    expect(SPORT_STATUSES).toContain(sport.status);
    expect(sport.metrics.length).toBeGreaterThan(0);
    expect(new Set(sport.metrics).size).toBe(sport.metrics.length);
    sport.metrics.forEach((metricId) => {
      expect(METRICS[metricId]).toBeDefined();
    });
  });

  test("sport IDs are unique", () => {
    expect(Object.keys(SPORTS)).toHaveLength(SPORT_LIST.length);
  });

  test("every file in sports/ is registered, under a matching ID", () => {
    const files = fs
      .readdirSync(SPORTS_DIR)
      .filter((file) => file.endsWith(".js") && file !== "index.js")
      .map((file) => file.replace(/\.js$/, ""))
      .sort();
    expect(SPORT_LIST.map((sport) => sport.id).sort()).toEqual(files);
  });
});

describe("helpers", () => {
  test("listSports hides comingSoon sports unless asked", () => {
    const enabled = listSports();
    expect(enabled.every((sport) => sport.status === "enabled")).toBe(true);
    expect(listSports({ includeComingSoon: true })).toHaveLength(SPORT_LIST.length);
  });

  test("getSurveyMetricIds merges sports, keeps common metrics first and skips duplicates", () => {
    const ids = getSurveyMetricIds(["basketball", "volleyball"]);
    expect(ids.slice(0, COMMON_METRICS.length)).toEqual(COMMON_METRICS);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining([...SPORTS.basketball.metrics, ...SPORTS.volleyball.metrics]));
  });

  test("getSurveyMetricIds ignores unknown sports", () => {
    expect(getSurveyMetricIds(["curling"])).toEqual(COMMON_METRICS);
  });

  test("getSurveyMetricIds skips deprecated metrics", () => {
    METRICS.wingspan.deprecated = true;
    try {
      expect(getSurveyMetricIds(["basketball"])).not.toContain("wingspan");
    } finally {
      delete METRICS.wingspan.deprecated;
    }
  });

  test("getCanonicalUnit", () => {
    expect(getCanonicalUnit("wingspan")).toBe("cm");
    expect(getCanonicalUnit("beep_test_level")).toBeNull();
    expect(getCanonicalUnit("nope")).toBeNull();
  });

  test("normalizeMetricValue converts to the canonical unit", () => {
    expect(normalizeMetricValue("wingspan", 78, "in")).toEqual({ ok: true, value: 198.12, unit: "cm" });
    expect(normalizeMetricValue("wingspan", "198", "cm")).toEqual({ ok: true, value: 198, unit: "cm" });
    expect(normalizeMetricValue("pitch_velocity", 90, "mph")).toEqual({ ok: true, value: 144.84096, unit: "km/h" });
    expect(normalizeMetricValue("mile_run", 5, "min")).toEqual({ ok: true, value: 300, unit: "s" });
    expect(normalizeMetricValue("bench_press_reps_225", 12)).toEqual({ ok: true, value: 12, unit: "count" });
    expect(normalizeMetricValue("beep_test_level", 11.5)).toEqual({ ok: true, value: 11.5, unit: null });
    expect(normalizeMetricValue("dominant_hand", "left")).toEqual({ ok: true, value: "left", unit: null });
  });

  test("normalizeMetricValue uses the first input unit by default", () => {
    expect(normalizeMetricValue("wingspan", 78).value).toBe(198.12);
  });

  test("normalizeMetricValue rejects bad input", () => {
    expect(normalizeMetricValue("nope", 1).error).toBe("UNKNOWN_METRIC");
    expect(normalizeMetricValue("wingspan", "abc", "in").error).toBe("NOT_A_NUMBER");
    expect(normalizeMetricValue("wingspan", "", "in").error).toBe("NOT_A_NUMBER");
    expect(normalizeMetricValue("wingspan", 78, "kg").error).toBe("INVALID_UNIT");
    expect(normalizeMetricValue("wingspan", 500, "in").error).toBe("OUT_OF_RANGE");
    expect(normalizeMetricValue("bench_press_reps_225", 2.5).error).toBe("NOT_A_WHOLE_NUMBER");
    expect(normalizeMetricValue("dominant_hand", "neither").error).toBe("INVALID_OPTION");
  });
});
