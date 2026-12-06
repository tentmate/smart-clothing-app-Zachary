import React from "react";
import { View, StyleSheet, Platform } from "react-native";
import { HelperText, SegmentedButtons, Text, TextInput } from "react-native-paper";

import {
  getSport,
  getSurveyMetricIds,
  getMetric,
  answerUnit,
  describeMetricError,
} from "../../constants/athleticProfile";

/**
 * The sport-specific part of the athletic-profile survey.
 *
 * Renders one input per metric of the selected sport and nothing when no sport is selected,
 * so the survey grows when the athlete picks a sport. Every answer is optional.
 *
 * Props:
 *   sportId   Selected sport ID, or "" / null.
 *   answers   { [metricId]: { value: string, unit?: string } }
 *   errors    { [metricId]: error code from normalizeMetricValue }
 *   onChange  (metricId, { value, unit }) => void
 */
const SportMetricsFields = ({ sportId, answers = {}, errors = {}, onChange }) => {
  const sport = getSport(sportId);
  if (!sport) return null;

  const metricIds = getSurveyMetricIds([sport.id]);

  return (
    <View style={styles.section} testID="sport-metrics-fields">
      <Text style={styles.heading}>{sport.label} metrics</Text>
      <Text style={styles.note}>
        Optional. Fill in what you know; you can add the rest later from your profile.
      </Text>

      {metricIds.map((metricId) => (
        <MetricField
          key={metricId}
          metricId={metricId}
          answer={answers[metricId] || { value: "" }}
          error={errors[metricId]}
          onChange={(answer) => onChange(metricId, answer)}
        />
      ))}
    </View>
  );
};

const MetricField = ({ metricId, answer, error, onChange }) => {
  const metric = getMetric(metricId);
  const unit = answerUnit(metricId, answer);

  if (metric.type === "choice") {
    const helper = error ? describeMetricError(metricId, error) : metric.help;
    return (
      <View style={styles.field} testID={`metric-${metricId}`}>
        <Text style={styles.label}>{metric.label}</Text>
        <SegmentedButtons
          value={answer.value}
          // Pressing the selected option again clears the answer.
          onValueChange={(value) => onChange({ value: value === answer.value ? "" : value })}
          buttons={metric.options.map((option) => ({ value: option.value, label: option.label }))}
        />
        <HelperText type={error ? "error" : "info"} visible>
          {helper}
        </HelperText>
      </View>
    );
  }

  const units = metric.inputUnits || [];
  // Longer times (those offered in minutes) can be typed as m:ss, which needs a colon key.
  const acceptsClockTime = metric.type === "duration" && units.includes("min");
  const keyboardType = acceptsClockTime
    ? Platform.select({ ios: "numbers-and-punctuation", default: "default" })
    : metric.type === "count"
      ? "number-pad"
      : "decimal-pad";
  const helper = error
    ? describeMetricError(metricId, error, unit)
    : acceptsClockTime
      ? `${metric.help} Enter it in the chosen unit or as a time, e.g. 5:30.`
      : metric.help;
  const showUnitPicker = units.length > 1;
  const fixedUnit = units.length === 1 ? units[0] : null;

  return (
    <View style={styles.field} testID={`metric-${metricId}`}>
      <View style={styles.inputRow}>
        <TextInput
          mode="outlined"
          label={metric.label}
          value={answer.value}
          onChangeText={(text) => onChange({ value: text, unit })}
          keyboardType={keyboardType}
          placeholder={acceptsClockTime ? "e.g. 5:30" : undefined}
          error={Boolean(error)}
          right={fixedUnit ? <TextInput.Affix text={fixedUnit} /> : undefined}
          style={styles.input}
          accessibilityLabel={metric.label}
        />
      </View>
      {showUnitPicker && (
        <SegmentedButtons
          density="small"
          value={unit}
          onValueChange={(nextUnit) => onChange({ value: answer.value, unit: nextUnit })}
          buttons={units.map((u) => ({ value: u, label: u }))}
          style={styles.unitPicker}
        />
      )}
      <HelperText type={error ? "error" : "info"} visible>
        {helper}
      </HelperText>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginTop: 10,
  },
  heading: {
    fontSize: 18,
    fontWeight: "bold",
  },
  note: {
    fontSize: 14,
    marginTop: 4,
    marginBottom: 8,
  },
  field: {
    marginTop: 6,
  },
  label: {
    fontSize: 16,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    backgroundColor: "white",
  },
  unitPicker: {
    marginTop: 6,
  },
});

export default SportMetricsFields;
