import { expectTypeOf, test } from "vitest";
import type { Model, Models, TrainingSelection } from "../index";

type InitialSelection = Parameters<typeof TrainingSelection.fromModel>;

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
