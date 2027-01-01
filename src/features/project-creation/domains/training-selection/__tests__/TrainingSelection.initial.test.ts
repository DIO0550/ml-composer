import { expect, test } from "vitest";
import { Models, TrainingSelection } from "../index";

test("Whisperの固定項目は他の手法の選択が残っていても上書きされない", () => {
  const choices = {
    optimizer: "adam",
    training: "fromScratch",
    metric: "rmse",
    preprocessing: "none",
    loss: "meanSquaredError",
  } as const;
  expect(TrainingSelection.fromModel(Models.Whisper, choices)).toStrictEqual({
    optimizer: "adam",
    training: "fineTuning",
    metric: "characterErrorRate",
    preprocessing: "mono16Khz",
    loss: "crossEntropy",
  });
});

test("近傍法の損失と最適化は他の手法の選択が残っていても対象外になる", () => {
  const choices = {
    preprocessing: "none",
    metric: "f1",
    optimizer: "adam",
    loss: "crossEntropy",
  } as const;
  expect(TrainingSelection.fromModel(Models.Neighbors, choices)).toMatchObject({
    preprocessing: "none",
    metric: "f1",
    loss: "inactive",
    optimizer: "inactive",
  });
});
