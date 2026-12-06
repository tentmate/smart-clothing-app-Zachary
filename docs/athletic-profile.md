# Athletic profile: sports and metrics

The athletic-profile survey asks each athlete for measurements and test results that matter
for their sports, such as wingspan and vertical jump for basketball, or pop time and exit
velocity for baseball. Coaches see the answers on the
[Coaching Dashboard](https://github.com/CSU-Northridge-ARCS-Dev/coaching-dashboard).

The survey is built entirely from the configuration described here. Adding a sport or a
metric means editing data files. No screen code changes.

## How the survey works

The survey is the existing **Please enter your details** modal (`DataCollectModal`). It opens
after signup and from **Profile → Metrics Data → EDIT**.

1. The athlete fills in gender, date of birth, height and weight as before, and picks their
   sport from the **Sport** dropdown (the enabled sports in `sports/`).
2. Picking a sport adds a **"<Sport> metrics"** section with one input per metric of **that
   sport only**. Switching sports swaps the section. Every answer is optional.
3. **Save** checks the answers. A value that isn't a number or is out of range is highlighted
   with the allowed range in the athlete's unit, and the modal stays open. Otherwise it saves.
4. Reopening the modal pre-fills the saved sport and answers, so the athlete can fill in the
   rest later. Answers given for another sport are kept (not shown, not deleted), and a metric
   shared by two sports is answered once.
5. The Profile screen lists the selected sport's saved answers.

**Cancel** closes without saving. **Skip** (shown right after signup) saves the profile fields as
before and leaves the metrics untouched.

### What gets saved

On `Users/{uid}`, through the existing `startUpdateUserData`:

- `sports`: the selected sport's ID, such as `"basketball"`. Older values from the previous
  dropdown (`"american football"`, `"table tennis"`) are read as the matching ID and replaced
  the next time the athlete saves.
- `athleticMetrics`: a map keyed by metric ID:

  ```js
  athleticMetrics: {
    wingspan: {
      value: 198.12,            // canonical unit (see below)
      unit: "cm",
      enteredValue: 78,         // what the athlete typed, shown back in the form
      enteredUnit: "in",
      source: "self_reported",
      updatedAt: "2026-12-05T20:00:00.000Z",
    },
  }
  ```

  Clearing an answer removes its entry. An answer saved again unchanged keeps its `updatedAt`.

## Where things are

All paths are under `SmartClothingApp/`.

| File | What it holds |
| --- | --- |
| `src/constants/athleticProfile/metrics.js` | Each metric, defined once: label, category, value type, input units, allowed range, how to measure it |
| `src/constants/athleticProfile/sports/<sport_id>.js` | One file per sport: its ID, label, status and the IDs of the metrics to ask |
| `src/constants/athleticProfile/sports/index.js` | The list of sport files |
| `src/constants/athleticProfile/unitTypes.js` | Value types (`length`, `duration`, `speed`, ...) and unit conversions |
| `src/constants/athleticProfile/index.js` | Lookups the app uses: `listSports`, `getSurveyMetricIds`, ... |
| `src/constants/athleticProfile/normalize.js` | `normalizeMetricValue`: converts an answer to the canonical unit and range-checks it |
| `src/constants/athleticProfile/survey.js` | Survey helpers: `toSportId`, `toFormAnswers`, `applyMetricAnswers`, `describeMetricError`, `formatSavedMetric` |
| `src/components/DataCollectModal/index.jsx` | The survey modal: profile fields, sport dropdown, Save / Cancel / Skip |
| `src/components/DataCollectModal/SportMetricsFields.jsx` | The inputs for the selected sport's metrics, built from the config |
| `__test__/__unit-test__/__constants-test__/athleticProfile.unit.test.js` | Checks every sport and metric, and the helpers. Run it after any change |
| `__test__/__unit-test__/__components-test__/DataCollectModal.unit.test.js` | The survey: fields per sport, pre-fill, Save, Cancel, Skip |

## How it fits together

- **Metrics are defined once.** Many sports share a metric (wingspan, sprint times, vertical
  jump). Sports refer to metrics by ID, so a shared metric has the same label, units and limits
  everywhere, and an athlete who plays two sports answers it once.
- **Sports list metric IDs.** There's no position-specific list yet: a sport lists every metric
  for all its positions (a baseball outfielder is still asked for pop time). Every answer is
  optional, so athletes skip what doesn't apply or what they don't know.
- **Common metrics** (`COMMON_METRICS` in `index.js`) would be asked of every athlete. It's
  empty: the survey asks only the selected sport's metrics. Height, weight, date of birth and
  gender are not metrics here: the profile fields already collect them.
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

A `duration` can also be typed as a clock time: `m:ss` (`5:30`) or `h:mm:ss` (`1:02:15`), with
optional decimals on the seconds (`1:58.4`). The chosen unit is ignored then, and the answer is
saved with `enteredValue: "5:30"` and `enteredUnit: null`. Durations offered in minutes show a
keyboard with a colon key and a hint saying so.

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

- **More than one sport.** An athlete picks one sport, saved as a string in `sports`. Supporting
  several would mean a list of IDs and asking `getSurveyMetricIds` for all of them (it already
  accepts a list).
- **History.** Each metric keeps only its latest answer. Tracking progress over a season would
  need a history (for example a subcollection of readings).
- **Sharing with the dashboard.** The dashboard needs the same sport and metric IDs, labels and
  units to show answers. It currently shows `sports` as stored, so it now shows the ID
  (`american_football`) rather than a label. Its team builder has its own sport list today (Soccer, Basketball,
  Volleyball and "Baseball/Softball" enabled; Track & Field, Water Polo and Tennis locked).
- **Position-specific metrics.** Sports could later add a `positions` map of extra metrics per
  position. Until then, every metric for a sport is asked.
