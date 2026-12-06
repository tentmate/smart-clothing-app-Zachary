/**
 * Catalog of athletic-profile metrics.
 *
 * Each metric is defined once here and referenced by ID from the sport files in `sports/`.
 * A metric shared by several sports (wingspan, vertical jump, sprint times) is still defined
 * only once, so its label, units and limits stay the same everywhere.
 *
 * Fields:
 *   label       Name shown to the athlete.
 *   category    One of METRIC_CATEGORIES, used to group questions in the survey.
 *   type        One of the keys of UNIT_TYPES (unitTypes.js). Values are saved in that type's
 *               canonical unit.
 *   inputUnits  Units the athlete may enter, from that type's `units`. The first is the default.
 *               Omit for `number` and `choice`.
 *   min, max    Allowed range, in the canonical unit. Required for numeric types.
 *   step        Optional input step (for example 0.01 for sprint times).
 *   options     Required for `choice`: [{ value, label }].
 *   help        One line on how to measure it.
 *   deprecated  Optional. `true` stops the survey asking for it while keeping saved data
 *               readable. Never delete or rename a metric ID once athletes have answered it.
 *
 * IDs are snake_case and never change. Every answer in the survey is optional.
 */

export const METRIC_CATEGORIES = {
  general: "General",
  anthropometric: "Body measurements",
  power: "Power",
  speed: "Speed",
  agility: "Agility",
  endurance: "Endurance",
  strength: "Strength",
  skill: "Sport skills",
};

export const METRICS = {
  // ------------------------------------------------------------------ general
  dominant_hand: {
    label: "Dominant hand",
    category: "general",
    type: "choice",
    options: [
      { value: "right", label: "Right" },
      { value: "left", label: "Left" },
      { value: "both", label: "Both" },
    ],
    help: "The hand you throw or write with.",
  },

  // ------------------------------------------------------------------ body measurements
  wingspan: {
    label: "Wingspan",
    category: "anthropometric",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 120, max: 260,
    help: "Fingertip to fingertip with both arms straight out to the sides.",
  },
  standing_reach: {
    label: "Standing reach",
    category: "anthropometric",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 150, max: 300,
    help: "Highest point you can touch with one hand, standing flat-footed.",
  },
  hand_span: {
    label: "Hand span",
    category: "anthropometric",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 15, max: 30,
    step: 0.1,
    help: "Tip of the thumb to tip of the little finger, hand spread wide.",
  },

  // ------------------------------------------------------------------ power
  standing_vertical_jump: {
    label: "Standing vertical jump",
    category: "power",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 10, max: 110,
    help: "Jump from standing with no step. Jump reach minus standing reach.",
  },
  max_vertical_jump: {
    label: "Max vertical jump (with approach)",
    category: "power",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 15, max: 120,
    help: "Jump with a running approach. Jump reach minus standing reach.",
  },
  standing_broad_jump: {
    label: "Standing broad jump",
    category: "power",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 100, max: 380,
    help: "Two-footed jump forward from standing; measured to the back of the closest heel.",
  },
  block_jump_reach: {
    label: "Block jump reach",
    category: "power",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 200, max: 380,
    help: "Highest point touched on a two-footed block jump with no approach.",
  },
  approach_jump_reach: {
    label: "Approach jump reach",
    category: "power",
    type: "length",
    inputUnits: ["in", "cm"],
    min: 200, max: 400,
    help: "Highest point touched on a spike approach jump.",
  },
  long_jump: {
    label: "Long jump (best)",
    category: "power",
    type: "length",
    inputUnits: ["m", "ft"],
    min: 200, max: 900,
    step: 1,
    help: "Personal best in competition or a timed practice.",
  },
  high_jump: {
    label: "High jump (best)",
    category: "power",
    type: "length",
    inputUnits: ["m", "ft"],
    min: 80, max: 250,
    step: 1,
    help: "Personal best height cleared.",
  },
  shot_put: {
    label: "Shot put (best)",
    category: "power",
    type: "length",
    inputUnits: ["m", "ft"],
    min: 300, max: 2400,
    step: 1,
    help: "Personal best distance with your competition-weight shot.",
  },

  // ------------------------------------------------------------------ speed
  sprint_10m: {
    label: "10 m sprint",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 1.3, max: 3.5,
    step: 0.01,
    help: "From a standing start.",
  },
  sprint_30m: {
    label: "30 m sprint",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 3, max: 7,
    step: 0.01,
    help: "From a standing start.",
  },
  sprint_40m: {
    label: "40 m sprint",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 4, max: 9,
    step: 0.01,
    help: "From a standing start.",
  },
  sprint_40yd: {
    label: "40-yard dash",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 4, max: 9,
    step: 0.01,
    help: "From a three-point or standing start.",
  },
  sprint_60yd: {
    label: "60-yard dash",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 5.5, max: 12,
    step: 0.01,
    help: "From a standing start.",
  },
  sprint_100m: {
    label: "100 m (best)",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 9.5, max: 20,
    step: 0.01,
    help: "Personal best time.",
  },
  sprint_200m: {
    label: "200 m (best)",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 19, max: 45,
    step: 0.01,
    help: "Personal best time.",
  },
  sprint_three_quarter_court: {
    label: "Three-quarter-court sprint",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 2.8, max: 5,
    step: 0.01,
    help: "Baseline to the far free-throw line.",
  },
  home_to_first: {
    label: "Home to first",
    category: "speed",
    type: "duration",
    inputUnits: ["s"],
    min: 3, max: 6.5,
    step: 0.01,
    help: "From the swing (or bunt) to touching first base.",
  },
  reaction_time: {
    label: "Reaction time",
    category: "speed",
    type: "duration",
    inputUnits: ["ms", "s"],
    min: 0.1, max: 1,
    step: 0.001,
    help: "Average from a visual reaction test.",
  },

  // ------------------------------------------------------------------ agility
  lane_agility: {
    label: "Lane agility drill",
    category: "agility",
    type: "duration",
    inputUnits: ["s"],
    min: 9, max: 16,
    step: 0.01,
    help: "Around the lane: sprint, shuffle, backpedal, shuffle.",
  },
  pro_agility: {
    label: "Pro agility (5-10-5 shuttle)",
    category: "agility",
    type: "duration",
    inputUnits: ["s"],
    min: 3.7, max: 7,
    step: 0.01,
    help: "5 yards one way, 10 back, 5 to the start.",
  },
  three_cone_drill: {
    label: "Three-cone drill",
    category: "agility",
    type: "duration",
    inputUnits: ["s"],
    min: 6.2, max: 11,
    step: 0.01,
    help: "Cones 5 yards apart in an L.",
  },
  t_test: {
    label: "T-test",
    category: "agility",
    type: "duration",
    inputUnits: ["s"],
    min: 7.5, max: 16,
    step: 0.01,
    help: "Sprint forward, shuffle left, right, left, backpedal.",
  },

  // ------------------------------------------------------------------ endurance
  yo_yo_ir1: {
    label: "Yo-Yo Intermittent Recovery Test (level 1)",
    category: "endurance",
    type: "distance",
    inputUnits: ["m"],
    min: 40, max: 5000,
    step: 40,
    help: "Total distance covered.",
  },
  beep_test_level: {
    label: "Beep test (multistage fitness test)",
    category: "endurance",
    type: "number",
    min: 1, max: 21,
    step: 0.1,
    help: "Level reached. Enter level 11, shuttle 5 as 11.5.",
  },
  run_400m: {
    label: "400 m (best)",
    category: "endurance",
    type: "duration",
    inputUnits: ["s", "min"],
    min: 43, max: 120,
    step: 0.01,
    help: "Personal best time.",
  },
  run_800m: {
    label: "800 m (best)",
    category: "endurance",
    type: "duration",
    inputUnits: ["min", "s"],
    min: 100, max: 300,
    step: 0.01,
    help: "Personal best time.",
  },
  mile_run: {
    label: "Mile (best)",
    category: "endurance",
    type: "duration",
    inputUnits: ["min", "s"],
    min: 220, max: 900,
    step: 0.1,
    help: "Personal best time.",
  },
  run_5k: {
    label: "5 km (best)",
    category: "endurance",
    type: "duration",
    inputUnits: ["min", "s"],
    min: 750, max: 3600,
    step: 1,
    help: "Personal best time.",
  },
  run_10k: {
    label: "10 km (best)",
    category: "endurance",
    type: "duration",
    inputUnits: ["min", "s"],
    min: 1580, max: 7200,
    step: 1,
    help: "Personal best time.",
  },
  weekly_distance: {
    label: "Typical weekly running distance",
    category: "endurance",
    type: "distance",
    inputUnits: ["mi", "km"],
    min: 0, max: 300000,
    help: "Average over a normal training week.",
  },
  swim_50m_freestyle: {
    label: "50 m freestyle",
    category: "endurance",
    type: "duration",
    inputUnits: ["s"],
    min: 20, max: 90,
    step: 0.01,
    help: "Personal best time.",
  },
  swim_200m_freestyle: {
    label: "200 m freestyle",
    category: "endurance",
    type: "duration",
    inputUnits: ["min", "s"],
    min: 100, max: 400,
    step: 0.01,
    help: "Personal best time.",
  },

  // ------------------------------------------------------------------ strength
  bench_press_1rm: {
    label: "Bench press (1-rep max)",
    category: "strength",
    type: "mass",
    inputUnits: ["lb", "kg"],
    min: 20, max: 300,
    help: "Heaviest single rep with good form.",
  },
  bench_press_reps_225: {
    label: "Bench press reps at 225 lb",
    category: "strength",
    type: "count",
    min: 0, max: 60,
    step: 1,
    help: "Most reps at 225 lb (102 kg) in one set.",
  },
  back_squat_1rm: {
    label: "Back squat (1-rep max)",
    category: "strength",
    type: "mass",
    inputUnits: ["lb", "kg"],
    min: 20, max: 400,
    help: "Heaviest single rep to parallel or below.",
  },
  grip_strength: {
    label: "Grip strength (dominant hand)",
    category: "strength",
    type: "mass",
    inputUnits: ["kg", "lb"],
    min: 10, max: 100,
    step: 0.5,
    help: "Best of three squeezes on a hand dynamometer.",
  },

  // ------------------------------------------------------------------ sport skills
  throwing_velocity: {
    label: "Throwing velocity",
    category: "skill",
    type: "speed",
    inputUnits: ["mph", "km/h"],
    min: 30, max: 170,
    help: "Top measured throwing speed (radar).",
  },
  pitch_velocity: {
    label: "Pitch velocity",
    category: "skill",
    type: "speed",
    inputUnits: ["mph", "km/h"],
    min: 30, max: 175,
    help: "Top measured pitch speed (radar).",
  },
  exit_velocity: {
    label: "Exit velocity",
    category: "skill",
    type: "speed",
    inputUnits: ["mph", "km/h"],
    min: 30, max: 200,
    help: "Top measured ball speed off the bat.",
  },
  pop_time: {
    label: "Pop time",
    category: "skill",
    type: "duration",
    inputUnits: ["s"],
    min: 1.6, max: 3,
    step: 0.01,
    help: "Catcher: glove to the fielder's glove at second base.",
  },
  serve_velocity: {
    label: "Serve velocity",
    category: "skill",
    type: "speed",
    inputUnits: ["mph", "km/h"],
    min: 30, max: 260,
    help: "Top measured serve speed (radar).",
  },
  smash_speed: {
    label: "Smash speed",
    category: "skill",
    type: "speed",
    inputUnits: ["mph", "km/h"],
    min: 50, max: 450,
    help: "Top measured smash speed (radar or sensor racket).",
  },
};
