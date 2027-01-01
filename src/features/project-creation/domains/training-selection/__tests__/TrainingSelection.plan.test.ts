import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { Models, TrainingSelection } from "../index";

test("直近値では前処理が固定され、評価指標は選択できる", () => {
  expect(TrainingSelection.collectOptions(Models.LastValue)).toMatchObject({
    preprocessing: {
      status: "fixed",
      values: ["lastObservation"],
      reason: "singleChoice",
    },
    metric: {
      status: "editable",
      values: ["mae", "rmse"],
      reason: "multipleChoices",
    },
  });
});

test("直近値では損失と最適化がそれぞれの理由で対象外になる", () => {
  const options = TrainingSelection.collectOptions(Models.LastValue);
  expect(options.loss).toStrictEqual({ status: "inactive", reason: "noLoss" });
  expect(options.optimizer).toStrictEqual({
    status: "inactive",
    reason: "noGradient",
  });
});

test("直近値では以前の損失と最適化を学習条件から除く", () => {
  const selection = {
    preprocessing: "lastObservation",
    training: "baseline",
    metric: "rmse",
  } as const;
  expect(
    TrainingSelection.toTrainingPlan(
      {
        ...selection,
        loss: "meanSquaredError",
        optimizer: "gradientDescent",
      },
      Models.LastValue,
    ),
  ).toStrictEqual(
    Result.ok({ task: "forecasting", model: "lastValue", ...selection }),
  );
});

test("リッジ回帰では損失を残し、以前の最適化だけを除く", () => {
  const selection = {
    preprocessing: "standardizeLags",
    training: "fitCoefficients",
    loss: "l2SquaredError",
    metric: "rmse",
  } as const;
  expect(
    TrainingSelection.toTrainingPlan(
      { ...selection, optimizer: "gradientDescent" },
      Models.Ridge,
    ),
  ).toStrictEqual(
    Result.ok({ task: "forecasting", model: "ridge", ...selection }),
  );
});

const Whisper = TrainingSelection.fromModel(Models.Whisper, {
  optimizer: "adam",
});

test("Whisperでは固定の損失と選んだ最適化を学習条件に残す", () => {
  const plan = TrainingSelection.toTrainingPlan(Whisper, Models.Whisper);
  expect(Result.unwrap(plan)).toMatchObject({
    loss: "crossEntropy",
    optimizer: "adam",
  });
});

test.each([
  ["gradientDescent", "incompatible", "unsupportedChoice"],
  ["unverified", "unverified", "unverifiedSetting"],
] as const)("Whisperの最適化が%sなら%sとして%sを示す", (optimizer, status, reason) => {
  expect(
    TrainingSelection.toTrainingPlan({ ...Whisper, optimizer }, Models.Whisper),
  ).toEqual(Result.err({ status, reason, setting: "optimizer" }));
});
