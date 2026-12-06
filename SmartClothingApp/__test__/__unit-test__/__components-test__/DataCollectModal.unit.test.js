/**
 * Unit tests for the athletic-profile part of DataCollectModal and SportMetricsFields.
 *
 * The survey shows only the selected sport's metrics, pre-fills answers saved earlier, and
 * on Save writes them to `athleticMetrics` while keeping answers saved for other metrics.
 *
 * Mocks:
 * - userActions.startUpdateUserData and appActions.userMetricsDataModalVisible, so the test
 *   can check what Save dispatches without Firebase.
 *
 * @file DataCollectModal.unit.test.js
 */

import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { Provider } from "react-redux";
import { Provider as PaperProvider } from "react-native-paper";
import configureMockStore from "redux-mock-store";

import DataCollectModal from "../../../src/components/DataCollectModal";
import SportMetricsFields from "../../../src/components/DataCollectModal/SportMetricsFields";
import { SPORTS, getMetric } from "../../../src/constants/athleticProfile";
import { startUpdateUserData } from "../../../src/actions/userActions";

jest.mock("../../../src/actions/userActions", () => ({
  startUpdateUserData: jest.fn((data) => ({ type: "TEST_UPDATE_USER_DATA", payload: data })),
}));

jest.mock("../../../src/actions/appActions", () => ({
  userMetricsDataModalVisible: jest.fn((visible, fromSignup) => ({
    type: "TEST_MODAL_VISIBLE",
    payload: { visible, fromSignup },
  })),
}));

const mockStore = configureMockStore([]);

const renderModal = (userMetricsData, { fromSignup = false } = {}) => {
  const store = mockStore({
    app: { userMetricsDataModalVisible: true, isFromSignUpScreen: fromSignup },
    user: { userMetricsData },
  });
  const utils = render(
    <Provider store={store}>
      <PaperProvider>
        <DataCollectModal />
      </PaperProvider>
    </Provider>
  );
  return { store, ...utils };
};

const baseProfile = {
  gender: "male",
  dob: { seconds: 946684800, nanoseconds: 0 },
  height: 74,
  weight: 190,
};

// react-native-paper animates its inputs; run those timers inside the test so they don't
// fire after it ends.
beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});

afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

describe("SportMetricsFields", () => {
  const renderFields = (props) =>
    render(
      <PaperProvider>
        <SportMetricsFields answers={{}} errors={{}} onChange={jest.fn()} {...props} />
      </PaperProvider>
    );

  test("renders nothing until a sport is selected", () => {
    const { queryByTestId } = renderFields({ sportId: "" });
    expect(queryByTestId("sport-metrics-fields")).toBeNull();
  });

  test("renders exactly the selected sport's metrics", () => {
    const { getByTestId, queryByTestId } = renderFields({ sportId: "basketball" });
    SPORTS.basketball.metrics.forEach((id) => expect(getByTestId(`metric-${id}`)).toBeTruthy());
    // A metric that basketball doesn't ask for.
    expect(queryByTestId("metric-pop_time")).toBeNull();
  });

  test("reports typed values with the default unit", () => {
    const onChange = jest.fn();
    const { getByLabelText } = renderFields({ sportId: "basketball", onChange });
    fireEvent.changeText(getByLabelText(getMetric("wingspan").label), "78");
    expect(onChange).toHaveBeenCalledWith("wingspan", { value: "78", unit: "in" });
  });

  test("shows an error message in place of the help text", () => {
    const { getByText } = renderFields({
      sportId: "basketball",
      answers: { wingspan: { value: "500", unit: "cm" } },
      errors: { wingspan: "OUT_OF_RANGE" },
    });
    expect(getByText("Enter a value between 120 and 260 cm.")).toBeTruthy();
  });
});

describe("DataCollectModal athletic metrics", () => {
  test("shows the saved sport's metrics, pre-filled, and maps an old sport value", () => {
    const { getByTestId, getByDisplayValue } = renderModal({
      ...baseProfile,
      sports: "american football", // saved by the older dropdown
      athleticMetrics: {
        sprint_40yd: { value: 4.6, unit: "s", enteredValue: 4.6, enteredUnit: "s" },
      },
    });
    expect(getByTestId("metric-sprint_40yd")).toBeTruthy();
    expect(getByDisplayValue("4.6")).toBeTruthy();
  });

  test("Save writes the sport's answers and keeps answers saved for other metrics", () => {
    const otherSport = { value: 2, unit: "s", enteredValue: 2, enteredUnit: "s", updatedAt: "old" };
    const { getByLabelText, getByText } = renderModal({
      ...baseProfile,
      sports: "basketball",
      athleticMetrics: { pop_time: otherSport },
    });

    fireEvent.changeText(getByLabelText(getMetric("wingspan").label), "78");
    fireEvent.press(getByText("Save"));

    expect(startUpdateUserData).toHaveBeenCalledTimes(1);
    const saved = startUpdateUserData.mock.calls[0][0];
    expect(saved.sports).toBe("basketball");
    expect(saved.athleticMetrics.pop_time).toEqual(otherSport);
    expect(saved.athleticMetrics.wingspan).toMatchObject({
      value: 198.12,
      unit: "cm",
      enteredValue: 78,
      enteredUnit: "in",
      source: "self_reported",
    });
  });

  test("Save accepts a time typed as m:ss", () => {
    const { getByLabelText, getByText } = renderModal({ ...baseProfile, sports: "running" });

    fireEvent.changeText(getByLabelText(getMetric("mile_run").label), "5:30");
    fireEvent.press(getByText("Save"));

    expect(startUpdateUserData.mock.calls[0][0].athleticMetrics.mile_run).toMatchObject({
      value: 330,
      unit: "s",
      enteredValue: "5:30",
      enteredUnit: null,
    });
  });

  test("Save with an invalid answer keeps the modal open and shows the error", () => {
    const { getByLabelText, getByText, store } = renderModal({ ...baseProfile, sports: "basketball" });

    fireEvent.changeText(getByLabelText(getMetric("wingspan").label), "500");
    fireEvent.press(getByText("Save"));

    expect(startUpdateUserData).not.toHaveBeenCalled();
    expect(store.getActions()).toEqual([]);
    expect(getByText("Some answers need fixing before you can save.")).toBeTruthy();
    expect(getByText("Enter a value between 47.24 and 102.36 in.")).toBeTruthy();
  });

  test("Cancel closes without saving", () => {
    const { getByText, store } = renderModal({ ...baseProfile, sports: "basketball" });
    fireEvent.press(getByText("Cancel"));
    expect(startUpdateUserData).not.toHaveBeenCalled();
    expect(store.getActions()).toEqual([{ type: "TEST_MODAL_VISIBLE", payload: { visible: false, fromSignup: false } }]);
  });

  test("Skip at signup saves the profile fields without touching metrics", () => {
    const { getByText } = renderModal(
      { gender: "No Data", dob: new Date(), height: "No Data", weight: "No Data", sports: "No Data" },
      { fromSignup: true }
    );
    fireEvent.press(getByText("Skip"));
    expect(startUpdateUserData).toHaveBeenCalledTimes(1);
    expect(startUpdateUserData.mock.calls[0][0].athleticMetrics).toEqual({});
  });
});
