# Athletic profile: sports and metrics

The athletic-profile survey asks each athlete for measurements and test results that matter
for their sports, such as wingspan and vertical jump for basketball, or pop time and exit
velocity for baseball. Coaches see the answers on the
[Coaching Dashboard](https://github.com/CSU-Northridge-ARCS-Dev/coaching-dashboard).

The survey is built entirely from the configuration described here. Adding a sport or a
metric means editing data files. No screen code changes.

> **Status:** the configuration and its tests exist. The survey screen and saving answers to
> Firestore are not built yet. The profile's existing Sports dropdown still uses the older
> `Sports` list in `src/utils/metrics.js`.

## Where things are

All paths are under `SmartClothingApp/`.

| File | What it holds |
| --- | --- |
| `src/constants/athleticProfile/metrics.js` | Each metric, defined once: label, category, value type, input units, allowed range, how to measure it |
| `src/constants/athleticProfile/sports/<sport_id>.js` | One file per sport: its ID, label, status and the IDs of the metrics to ask |
| `src/constants/athleticProfile/sports/index.js` | The list of sport files |
| `src/constants/athleticProfile/unitTypes.js` | Value types (`length`, `duration`, `speed`, ...) and unit conversions |
| `src/constants/athleticProfile/index.js` | Lookups the app uses: `listSports`, `getSurveyMetricIds`, `normalizeMetricValue`, ... |
| `__test__/__unit-test__/__constants-test__/athleticProfile.unit.test.js` | Checks every sport and metric. Run it after any change |

## How it fits together

- **Metrics are defined once.** Many sports share a metric (wingspan, sprint times, vertical
  jump). Sports refer to metrics by ID, so a shared metric has the same label, units and limits
  everywhere, and an athlete who plays two sports answers it once.
- **Sports list metric IDs.** There's no position-specific list yet: a sport lists every metric
  for all its positions (a baseball outfielder is still asked for pop time). Every answer is
  optional, so athletes skip what doesn't apply or what they don't know.
- **Common metrics** (`COMMON_METRICS` in `index.js`) are asked of every athlete. Height,
  weight, date of birth and gender are not metrics here: the existing profile already
  collects them.
- **What the survey asks:** `getSurveyMetricIds(["basketball", "volleyball"])` returns the
  common metrics, then each sport's metrics in order, each once, skipping deprecated ones.

### Value types and units

Each metric has a `type`. The type decides the input the survey shows and the units an athlete
can enter. Answers are saved in the type's canonical unit, so the dashboard never converts.

| Type | Saved as | Athletes can enter |
| --- | --- | --- |
| `length` | cm | cm, m, in, ft |
| `distance` | m | m, km, yd, mi |
| `mass` | kg | kg, lb |
| `duration` | s | s, ms, min |
| `speed` | km/h | km/h, mph, m/s |
| `count` | count | whole numbers only |
| `number` | (no unit) | a plain number, such as a test level |
| `choice` | (no unit) | one of the metric's `options` |

Each metric's `inputUnits` picks which of those units to offer, and the first one is the
default (for example `["in", "cm"]` for wingspan). `min` and `max` are always in the canonical
unit. `normalizeMetricValue(metricId, value, unit)` converts an answer, checks it, and returns
`{ ok: true, value, unit }` or `{ ok: false, error }`.

### IDs

Sport and metric IDs are lowercase `snake_case` (`american_football`, `standing_vertical_jump`).
They're what gets saved in Firestore and what the dashboard matches on. **Never rename or
delete an ID once athletes have answered it**: old answers would no longer match anything.
Change the `label` instead, or mark a metric `deprecated: true` to stop asking for it.

## Adding a sport

1. Copy a file in `src/constants/athleticProfile/sports/` to `<sport_id>.js`, for example
   `lacrosse.js`.
2. Set `id` (it must match the file name), `label` and `status`: `"enabled"` to let athletes
   choose it, or `"comingSoon"` to list it as locked.
3. List the metric IDs to ask, from `metrics.js`. If one you need is missing, add it first (below).
4. Import the file in `sports/index.js` and add it to `SPORT_LIST`, keeping the list alphabetical.
5. Run the test (below).

```js
// sports/lacrosse.js
export default {
  id: "lacrosse",
  label: "Lacrosse",
  status: "enabled",
  metrics: ["sprint_40yd", "pro_agility", "yo_yo_ir1", "throwing_velocity"],
};
```

## Adding a metric

1. Check `metrics.js` first. If an existing metric measures the same thing, reuse it.
2. Add an entry under the right category heading. Use an existing `type` if you can: a new type
   also needs an input component in the survey screen and an entry in `unitTypes.js`.
3. Fill in `label`, `category`, `type`, `inputUnits` (not for `count`, `number` or `choice`),
   `min` and `max` in the canonical unit, and a one-line `help` saying how to measure it.
4. Add its ID to the sports that should ask for it, and run the test.

```js
example_metric: {
  label: "Example metric",
  category: "power",          // a key of METRIC_CATEGORIES
  type: "length",             // a key of UNIT_TYPES
  inputUnits: ["in", "cm"],   // first one is the default
  min: 100, max: 380,         // in cm, the canonical unit for length
  step: 0.5,                  // optional
  help: "How to measure it, in one line.",
},
```

## Running the check

From `SmartClothingApp/`:

```sh
npx jest __test__/__unit-test__/__constants-test__/athleticProfile.unit.test.js
```

It fails if a sport lists a metric that doesn't exist, an ID isn't `snake_case`, a sport file
isn't registered (or its `id` doesn't match its file name), a metric offers a unit its type
doesn't support, or a range is backwards.

## Supported sports

The sport files are the source of truth. Currently: American Football, Badminton, Baseball,
Basketball, Rugby, Running, Soccer, Softball, Table Tennis, Tennis, Track & Field, Volleyball
and Water Polo.

The metrics chosen for each sport are common combine and fitness tests. They should be reviewed
with coaches before the survey ships.

## Not decided yet

- **Where answers are saved.** The proposal is one document per metric,
  `Users/{uid}/athleticMetrics/{metricId}` =
  `{ value, unit, enteredValue, enteredUnit, source: "self_reported", measuredAt, updatedAt }`,
  with `value` in the canonical unit. `source` leaves room for coach-verified or
  sensor-measured values later.
- **Sports as a list.** `Users/{uid}.sports` is currently one string from the older dropdown
  (for example `"american football"`). The survey needs a list of sport IDs
  (`["american_football"]`), plus a migration for existing values.
- **Sharing with the dashboard.** The dashboard needs the same sport and metric IDs, labels and
  units to show answers. Its team builder has its own sport list today (Soccer, Basketball,
  Volleyball and "Baseball/Softball" enabled; Track & Field, Water Polo and Tennis locked).
- **Position-specific metrics.** Sports could later add a `positions` map of extra metrics per
  position. Until then, every metric for a sport is asked.
