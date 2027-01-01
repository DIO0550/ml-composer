import { expect, test } from "vitest";
import { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import { ClassLabels } from "../../class-labels";
import { EvaluationMetric } from "../index";

const Classes = Result.unwrap(ClassLabels.create(["正常", "破損"]));

test("対象クラスの再現率では前後の空白を除いて対象ラベルを確定する", () => {
  expect(
    EvaluationMetric.create("targetRecall", Option.some("　破損 "), Classes),
  ).toEqual(
    Result.ok({
      metric: "targetRecall",
      targetLabel: Option.some("破損"),
    }),
  );
});

test.each([
  ["未指定", Option.none],
  ["候補外", Option.some("欠品")],
] as const)("対象ラベルが%sなら対象クラスの再現率を使えない", (_, target) => {
  expect(EvaluationMetric.create("targetRecall", target, Classes)).toEqual(
    Result.err({ status: "incompatible", reason: "invalidTargetLabel" }),
  );
});

test("マクロF1では以前の対象ラベルが候補に残っていても指定を外す", () => {
  expect(
    EvaluationMetric.create("macroF1", Option.some("破損"), Classes),
  ).toEqual(Result.ok({ metric: "macroF1", targetLabel: Option.none }));
});
