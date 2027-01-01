import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import type { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import { ClassLabels } from "../class-labels";
import { DataSplit, type DataSplits } from "../data-split";
import { EvaluationMetric } from "../evaluation-metric";
import { LearningInput } from "../learning-input";
import {
  LearningMethod,
  type TrainingError,
  type TrainingPlan,
  type TrainingSelection,
} from "../learning-method";
import {
  type ForecastInterval,
  type ForecastRange,
  LearningTemplate,
  type OutputFormat,
} from "../learning-template";
import { NeighborCount } from "../neighbor-count";

export { type LearningTemplate, LearningTemplates } from "../learning-template";

type Method<M extends TrainingPlan["model"]> = Pick<
  Extract<TrainingPlan, { model: M }>,
  "task" | "model"
>;

type Binary = Readonly<{ labels: readonly [string, string] }>;
type Classification = Readonly<{
  labels: TwoOrMoreArray<string>;
  split: typeof DataSplits.GroupWithDuplicates | typeof DataSplits.Duplicates;
}>;
type TableSplit = typeof DataSplits.Row | typeof DataSplits.FixedSample;

type Conditions =
  | (Method<"neighbors"> & Binary & Readonly<{ split: TableSplit; k: number }>)
  | (Method<"tree" | "logistic"> & Binary & Readonly<{ split: TableSplit }>)
  | (Method<"linear"> & Readonly<{ split: typeof DataSplits.Row }>)
  | (Method<"kMeans"> & Readonly<{ split: typeof DataSplits.Row }>)
  | (Method<"cnn" | "extractor"> &
      Classification &
      Readonly<{ targetLabel: Option<string> }>)
  | (Method<"multiclass"> & Classification)
  | (Method<"ridge" | "lastValue"> &
      Readonly<{
        split: typeof DataSplits.Chronological;
        interval: ForecastInterval;
        range: ForecastRange;
      }>)
  | (Method<"whisper"> & Readonly<{ split: typeof DataSplits.Speaker }>)
  | (Method<"gpt" | "lora"> & Readonly<{ split: typeof DataSplits.Document }>);

type SpecificField = "k" | "labels" | "targetLabel" | "interval" | "range";

type WithOnlyApplicableFields<C> = C extends Conditions
  ? C & Readonly<Partial<Record<Exclude<SpecificField, keyof C>, never>>>
  : never;

type Experiment = WithOnlyApplicableFields<Conditions> &
  Readonly<{
    input: LearningInput;
    format: OutputFormat;
  }>;

/** テンプレートと自由構成で共用する、学習条件の検査前の下書き。 */
export type LearningDraft = Experiment &
  Readonly<{ selection: TrainingSelection }>;

/** 入力と分割、検査した学習条件、希望する出力形式。 */
export type ExecutionSettings = Experiment & TrainingPlan;

/** 学習条件または下書き固有の設定が実行に使えない原因。 */
export type ExecutionError =
  | TrainingError
  | Readonly<{
      status: "incompatible";
      reason:
        | "groupSplitMismatch"
        | "invalidClassLabels"
        | "invalidTargetLabel"
        | "invalidNeighborCount";
    }>;

/**
 * タスクや手法に固有の設定を取り出す。
 * @param draft 編集した下書き
 * @param metric 手法に適合した指標
 * @returns 適用する設定、または分類ラベル、対象ラベル、近傍数の不備
 */
function toSpecificFields(
  draft: LearningDraft,
  metric: TrainingPlan["metric"],
): Result<Pick<Experiment, SpecificField>, ExecutionError> {
  if (draft.task === "forecasting") {
    return Result.ok({ interval: draft.interval, range: draft.range });
  }
  const classification =
    draft.task === "imageClassification" ||
    draft.task === "textClassification" ||
    draft.task === "binaryClassification";
  if (!classification) {
    return Result.ok({});
  }
  const classes = ClassLabels.create(draft.labels);
  if (!Result.isOk(classes)) {
    return classes;
  }
  if (draft.task === "imageClassification") {
    const evaluation = EvaluationMetric.create(
      metric,
      draft.targetLabel,
      classes.value,
    );
    return Result.map(evaluation, ({ targetLabel }) => ({
      ...classes.value,
      targetLabel,
    }));
  }
  if (draft.model === "neighbors") {
    return Result.map(NeighborCount.create(draft.k), ({ k }) => ({
      ...classes.value,
      k,
    }));
  }
  return classes;
}

export const LearningDraft = {
  /**
   * 組込みの初期値を展開する。
   * @param template 選択したテンプレート
   * @returns 編集用の下書き
   */
  fromTemplate(template: LearningTemplate): LearningDraft {
    return LearningTemplate.toInitialValues(template);
  },
  /**
   * 下書きから学習に渡す条件を組み立てる。
   * @param draft 検査する下書き
   * @returns 実行設定、または入力や学習条件、個別の設定が適合しない理由
   */
  toExecutionSettings(
    draft: LearningDraft,
  ): Result<ExecutionSettings, ExecutionError> {
    const { input, selection, format } = draft;
    const training = LearningMethod.toTrainingPlan(draft, input, selection);
    if (!Result.isOk(training)) {
      return training;
    }
    const split = DataSplit.create(draft.split, input);
    if (!Result.isOk(split)) {
      return split;
    }
    const fields = toSpecificFields(draft, training.value.metric);
    if (!Result.isOk(fields)) {
      return fields;
    }
    return Result.ok({
      input: LearningInput.create(input.source, input.columns),
      split: split.value,
      format,
      ...training.value,
      ...fields.value,
    } as ExecutionSettings);
  },
} as const;
