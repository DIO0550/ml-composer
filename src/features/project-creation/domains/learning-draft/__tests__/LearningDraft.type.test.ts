import { expectTypeOf, test } from "vitest";
import type { LearningDraft, LearningTemplate } from "../index";

test("組込み以外の名前は識別子に使えない", () => {
  expectTypeOf<"自由構成">().not.toExtend<LearningTemplate>();
  expectTypeOf<Parameters<typeof LearningDraft.fromTemplate>>().toEqualTypeOf<
    [LearningTemplate]
  >();
});

test("近傍法と時系列予測は固有の設定を混在させられない", () => {
  type Neighbors = Extract<LearningDraft, { model: "neighbors" }>;
  type Forecast = Extract<LearningDraft, { task: "forecasting" }>;
  expectTypeOf<"day">().not.toExtend<Neighbors["interval"]>();
  expectTypeOf<5>().not.toExtend<Forecast["k"]>();
  expectTypeOf<"fixedSample">().not.toExtend<Forecast["split"]>();
  expectTypeOf<Neighbors["labels"]>().toEqualTypeOf<
    readonly [string, string]
  >();
});

test("下書きには出力の候補だけを指定し、権限や試行結果を持たない", () => {
  expectTypeOf<string>().not.toExtend<LearningDraft["format"]>();
  expectTypeOf<
    Extract<"permissions" | "results" | "rows", keyof LearningDraft>
  >().toBeNever();
});
