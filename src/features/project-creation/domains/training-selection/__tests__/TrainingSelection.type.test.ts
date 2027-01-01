import { expectTypeOf, test } from "vitest";
import type { Model, Models, TrainingPlan, TrainingSelection } from "../index";

type InitialSelection = Parameters<typeof TrainingSelection.fromModel>;
type WhisperPlan = Extract<TrainingPlan, { model: "whisper" }>;

test("手法が未確定でも複数候補の選択は省けない", () => {
  expectTypeOf<
    [Model, Record<string, never>]
  >().not.toExtend<InitialSelection>();
});

test("初期選択には手法に対応する候補がすべて必要になる", () => {
  type Whisper = typeof Models.Whisper;
  expectTypeOf<[Whisper, { optimizer: "adam" }]>().toExtend<InitialSelection>();
  expectTypeOf<
    [Whisper, { optimizer: "gradientDescent" }]
  >().not.toExtend<InitialSelection>();
  expectTypeOf<
    [typeof Models.Neighbors, { metric: "f1" }]
  >().not.toExtend<InitialSelection>();
});

test("近傍法の学習条件には損失と最適化の項目がない", () => {
  type NeighborsPlan = Extract<TrainingPlan, { model: "neighbors" }>;
  expectTypeOf<keyof NeighborsPlan>().toEqualTypeOf<
    "task" | "model" | "preprocessing" | "training" | "metric"
  >();
});

test("Whisperの学習条件には損失と最適化の候補が残る", () => {
  expectTypeOf<WhisperPlan["loss"]>().toEqualTypeOf<"crossEntropy">();
  expectTypeOf<WhisperPlan["optimizer"]>().toEqualTypeOf<"sgd" | "adam">();
});

test("Whisperの学習条件に他の手法の最適化を指定できない", () => {
  expectTypeOf<
    Omit<WhisperPlan, "optimizer"> & { optimizer: "gradientDescent" }
  >().not.toExtend<TrainingPlan>();
});
