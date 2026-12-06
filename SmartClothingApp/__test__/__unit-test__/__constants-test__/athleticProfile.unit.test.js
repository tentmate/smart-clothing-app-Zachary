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

describe("survey helpers", () => {
  const {
    toSportId,
    toFormAnswers,
    applyMetricAnswers,
    describeMetricError,
    formatSavedMetric,
  } = require("../../../src/constants/athleticProfile");
  const NOW = "2026-12-05T20:00:00.000Z";

  test("toSportId accepts IDs, labels and the older dropdown's values", () => {
    expect(toSportId("basketball")).toBe("basketball");
    expect(toSportId("american football")).toBe("american_football");
    expect(toSportId("table tennis")).toBe("table_tennis");
    expect(toSportId("Track & Field")).toBe("track_and_field");
    expect(toSportId("No Data")).toBeNull();
    expect(toSportId("N/A")).toBeNull();
    expect(toSportId("")).toBeNull();
    expect(toSportId(undefined)).toBeNull();
    expect(toSportId(["running"])).toBeNull();
  });

  test("applyMetricAnswers saves canonical and entered values", () => {
    const result = applyMetricAnswers({}, { wingspan: { value: "78", unit: "in" } }, ["wingspan"], NOW);
    expect(result.ok).toBe(true);
    expect(result.athleticMetrics).toEqual({
      wingspan: {
        value: 198.12,
        unit: "cm",
        enteredValue: 78,
        enteredUnit: "in",
        source: "self_reported",
        updatedAt: NOW,
      },
    });
  });

  test("applyMetricAnswers only reads the given metrics and keeps other saved answers", () => {
    const saved = { pop_time: { value: 2, unit: "s", enteredValue: 2, enteredUnit: "s" } };
    const answers = {
      wingspan: { value: "200", unit: "cm" },
      pitch_velocity: { value: "90", unit: "mph" }, // not in this sport's list
    };
    const { athleticMetrics } = applyMetricAnswers(saved, answers, ["wingspan"], NOW);
    expect(Object.keys(athleticMetrics).sort()).toEqual(["pop_time", "wingspan"]);
  });

  test("applyMetricAnswers removes emptied answers and skips untouched ones", () => {
    const saved = {
      wingspan: { value: 200, unit: "cm", enteredValue: 200, enteredUnit: "cm" },
      standing_reach: { value: 250, unit: "cm", enteredValue: 250, enteredUnit: "cm" },
    };
    const { athleticMetrics } = applyMetricAnswers(
      saved,
      { wingspan: { value: "  " } },
      ["wingspan", "standing_reach", "hand_span"],
      NOW
    );
    expect(athleticMetrics).toEqual({ standing_reach: saved.standing_reach });
  });

  test("applyMetricAnswers keeps updatedAt when an answer didn't change", () => {
    const saved = { wingspan: { value: 198.12, unit: "cm", enteredValue: 78, enteredUnit: "in", updatedAt: "old" } };
    const { athleticMetrics } = applyMetricAnswers(saved, toFormAnswers(saved), ["wingspan"], NOW);
    expect(athleticMetrics.wingspan.updatedAt).toBe("old");
  });

  test("applyMetricAnswers reports errors and saves nothing new for them", () => {
    const result = applyMetricAnswers(
      {},
      { wingspan: { value: "500", unit: "in" }, standing_reach: { value: "abc", unit: "in" } },
      ["wingspan", "standing_reach"],
      NOW
    );
    expect(result.ok).toBe(false);
    expect(result.errors).toEqual({ wingspan: "OUT_OF_RANGE", standing_reach: "NOT_A_NUMBER" });
    expect(result.athleticMetrics).toEqual({});
  });

  test("applyMetricAnswers handles choice, count and number metrics", () => {
    const { ok, athleticMetrics } = applyMetricAnswers(
      {},
      {
        dominant_hand: { value: "left" },
        bench_press_reps_225: { value: "12" },
        beep_test_level: { value: "11.5" },
      },
      ["dominant_hand", "bench_press_reps_225", "beep_test_level"],
      NOW
    );
    expect(ok).toBe(true);
    expect(athleticMetrics.dominant_hand).toMatchObject({ value: "left", enteredValue: "left", unit: null, enteredUnit: null });
    expect(athleticMetrics.bench_press_reps_225).toMatchObject({ value: 12, unit: "count", enteredUnit: "count" });
    expect(athleticMetrics.beep_test_level).toMatchObject({ value: 11.5, unit: null, enteredUnit: null });
  });

  test("toFormAnswers turns saved answers back into form values", () => {
    expect(
      toFormAnswers({
        wingspan: { enteredValue: 78, enteredUnit: "in" },
        dominant_hand: { enteredValue: "left", enteredUnit: null },
        retired_metric: { enteredValue: 1 },
      })
    ).toEqual({ wingspan: { value: "78", unit: "in" }, dominant_hand: { value: "left" } });
    expect(toFormAnswers(undefined)).toEqual({});
  });

  test("describeMetricError gives the range in the chosen unit", () => {
    expect(describeMetricError("wingspan", "OUT_OF_RANGE", "cm")).toBe("Enter a value between 120 and 260 cm.");
    expect(describeMetricError("wingspan", "OUT_OF_RANGE", "in")).toBe("Enter a value between 47.24 and 102.36 in.");
    expect(describeMetricError("beep_test_level", "OUT_OF_RANGE")).toBe("Enter a value between 1 and 21.");
    expect(describeMetricError("wingspan", "NOT_A_NUMBER")).toBe("Enter a number.");
  });

  test("formatSavedMetric", () => {
    expect(formatSavedMetric("wingspan", { enteredValue: 78, enteredUnit: "in" })).toBe("78 in");
    expect(formatSavedMetric("dominant_hand", { enteredValue: "left" })).toBe("Left");
    expect(formatSavedMetric("bench_press_reps_225", { enteredValue: 12, enteredUnit: "count" })).toBe("12");
    expect(formatSavedMetric("wingspan", undefined)).toBeNull();
  });
});

describe("clock-time durations", () => {
  const {
    parseClockTime,
    applyMetricAnswers,
    toFormAnswers,
    describeMetricError,
    formatSavedMetric,
  } = require("../../../src/constants/athleticProfile");
  const NOW = "2026-12-05T20:00:00.000Z";

  test("parseClockTime reads m:ss and h:mm:ss", () => {
    expect(parseClockTime("5:30")).toBe(330);
    expect(parseClockTime("05:30")).toBe(330);
    expect(parseClockTime("1:58.4")).toBeCloseTo(118.4);
    expect(parseClockTime("1:02:15")).toBe(3735);
    expect(parseClockTime(" 17:45 ")).toBe(1065);
  });

  test("parseClockTime rejects malformed times", () => {
    ["5:75", "1:60:00", "5:", ":30", "5:3a", "1:2:3:4", "5.5:30", "abc"].forEach((text) =>
      expect(parseClockTime(text)).toBeNull()
    );
  });

  test("normalizeMetricValue accepts a clock time whatever unit is chosen", () => {
    expect(normalizeMetricValue("mile_run", "5:30", "min")).toEqual({ ok: true, value: 330, unit: "s" });
    expect(normalizeMetricValue("mile_run", "5:30", "s")).toEqual({ ok: true, value: 330, unit: "s" });
    expect(normalizeMetricValue("run_10k", "1:02:15")).toEqual({ ok: true, value: 3735, unit: "s" });
  });

  test("normalizeMetricValue checks clock times", () => {
    expect(normalizeMetricValue("mile_run", "5:75").error).toBe("INVALID_TIME");
    expect(normalizeMetricValue("mile_run", "2:00").error).toBe("OUT_OF_RANGE");
    // Only durations take clock times.
    expect(normalizeMetricValue("wingspan", "5:30", "in").error).toBe("NOT_A_NUMBER");
  });

  test("a clock time is saved as typed and shown back unchanged", () => {
    const { ok, athleticMetrics } = applyMetricAnswers({}, { mile_run: { value: "5:30", unit: "min" } }, ["mile_run"], NOW);
    expect(ok).toBe(true);
    expect(athleticMetrics.mile_run).toEqual({
      value: 330,
      unit: "s",
      enteredValue: "5:30",
      enteredUnit: null,
      source: "self_reported",
      updatedAt: NOW,
    });
    expect(toFormAnswers(athleticMetrics)).toEqual({ mile_run: { value: "5:30", unit: "min" } });
    expect(formatSavedMetric("mile_run", athleticMetrics.mile_run)).toBe("5:30");

    // Saving it again unchanged keeps its updatedAt.
    const again = applyMetricAnswers(athleticMetrics, toFormAnswers(athleticMetrics), ["mile_run"], "later");
    expect(again.athleticMetrics.mile_run.updatedAt).toBe(NOW);
  });

  test("error messages for durations mention clock times", () => {
    expect(describeMetricError("mile_run", "INVALID_TIME")).toBe("Enter a time like 5:30 (or 1:02:15 with hours).");
    expect(describeMetricError("mile_run", "NOT_A_NUMBER")).toBe("Enter a number or a time like 5:30.");
  });
});
