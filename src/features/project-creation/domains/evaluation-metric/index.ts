import { type None, Option, type Some } from "@/utils/option";
import { Result } from "@/utils/result";
import { ClassLabels } from "../class-labels";
import type { TrainingPlan } from "../training-selection";

/** 評価指標と、その指標が使う対象ラベル。 */
export type EvaluationMetric =
  | Readonly<{ metric: "targetRecall"; targetLabel: Some<string> }>
  | Readonly<{
      metric: Exclude<TrainingPlan["metric"], "targetRecall">;
      targetLabel: None;
    }>;

export const EvaluationMetric = {
  /**
   * 対象クラスの再現率ではラベルを照合し、それ以外では指定を外す。
   * @param metric 手法に適合した評価指標
   * @param target 編集した対象ラベル
   * @param classes 分類に使うラベル
   * @returns 評価条件、または必要なラベルが未指定か分類候補にない場合の不備
   */
  create(
    metric: EvaluationMetric["metric"],
    target: Option<string>,
    classes: ClassLabels,
  ): Result<
    EvaluationMetric,
    Readonly<{ status: "incompatible"; reason: "invalidTargetLabel" }>
  > {
    if (metric !== "targetRecall") {
      return Result.ok({ metric, targetLabel: Option.none });
    }
    const targetLabel = Option.map(target, (label) => label.trim());
    const valid =
      Option.isSome(targetLabel) &&
      ClassLabels.contains(classes, targetLabel.value);
    if (!valid) {
      return Result.err({
        status: "incompatible",
        reason: "invalidTargetLabel",
      });
    }
    return Result.ok({ metric, targetLabel });
  },
} as const;
