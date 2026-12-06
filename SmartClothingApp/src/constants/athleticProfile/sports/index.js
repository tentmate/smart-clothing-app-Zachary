/**
 * Registry of supported sports.
 *
 * To add a sport: create `<sport_id>.js` next to this file (copy an existing one), then add
 * it to the list below. Keep the list alphabetical. The unit test in
 * __test__/__unit-test__/__constants-test__/athleticProfile.unit.test.js checks every entry.
 */
import americanFootball from "./american_football";
import badminton from "./badminton";
import baseball from "./baseball";
import basketball from "./basketball";
import rugby from "./rugby";
import running from "./running";
import soccer from "./soccer";
import softball from "./softball";
import tableTennis from "./table_tennis";
import tennis from "./tennis";
import trackAndField from "./track_and_field";
import volleyball from "./volleyball";
import waterPolo from "./water_polo";

export const SPORT_LIST = [
  americanFootball,
  badminton,
  baseball,
  basketball,
  rugby,
  running,
  soccer,
  softball,
  tableTennis,
  tennis,
  trackAndField,
  volleyball,
  waterPolo,
];

/** `enabled` sports can be chosen; `comingSoon` sports are listed but cannot be chosen yet. */
export const SPORT_STATUSES = ["enabled", "comingSoon"];

/** Sports keyed by ID. */
export const SPORTS = Object.fromEntries(SPORT_LIST.map((sport) => [sport.id, sport]));
