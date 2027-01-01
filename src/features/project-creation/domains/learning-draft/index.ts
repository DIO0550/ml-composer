import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import type { ValueOf } from "@/types/ValueOf";
import type { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import type { LearningInput } from "../learning-input";
import type {
  TrainingError,
  TrainingPlan,
  TrainingSelection,
} from "../learning-method";

/** 初期値を選ぶための組込みテンプレート。 */
export const LearningTemplates = {
  Inspection: "inspection",
  Inquiry: "inquiry",
  Sales: "sales",
  SeasoningOcr: "seasoningOcr",
  Meeting: "meeting",
  Neighbors: "neighbors",
  Transcription: "transcription",
  Gpt: "gpt",
  Lora: "lora",
} as const;

/** 下書きの生成時に指定する識別子。 */
export type LearningTemplate = ValueOf<typeof LearningTemplates>;

type Method<M extends TrainingPlan["model"]> = Pick<
  Extract<TrainingPlan, { model: M }>,
  "task" | "model"
>;

type Binary = Readonly<{ labels: readonly [string, string] }>;
type Classification = Readonly<{
  labels: TwoOrMoreArray<string>;
  split: "groupWithDuplicates" | "duplicates";
}>;
type TableSplit = "row" | "fixedSample";

type Conditions =
  | (Method<"neighbors"> & Binary & Readonly<{ split: TableSplit; k: number }>)
  | (Method<"tree" | "logistic"> & Binary & Readonly<{ split: TableSplit }>)
  | (Method<"linear"> & Readonly<{ split: "row" }>)
  | (Method<"kMeans"> & Readonly<{ split: "row" }>)
  | (Method<"cnn" | "extractor"> &
      Classification &
      Readonly<{ targetLabel: Option<string> }>)
  | (Method<"multiclass"> & Classification)
  | (Method<"ridge" | "lastValue"> &
      Readonly<{
        split: "chronological";
        interval: "day" | "hour";
        range: "nonnegative" | "signed";
      }>)
  | (Method<"whisper"> & Readonly<{ split: "speaker" }>)
  | (Method<"gpt" | "lora"> & Readonly<{ split: "document" }>);

type SpecificField = "k" | "labels" | "targetLabel" | "interval" | "range";

type WithOnlyApplicableFields<C> = C extends Conditions
  ? C & Readonly<Partial<Record<Exclude<SpecificField, keyof C>, never>>>
  : never;

type Experiment = WithOnlyApplicableFields<Conditions> &
  Readonly<{
    input: LearningInput;
    format: "native" | "coreMl" | "onnx" | "safeTensors" | "reuse";
  }>;

/** テンプレートと自由構成で共用する、学習条件の検査前の下書き。 */
export type LearningDraft = Experiment &
  Readonly<{ selection: TrainingSelection }>;

/** 入力と分割、検査した学習条件、希望する出力形式。 */
export type ExecutionSettings = Experiment & TrainingPlan;

const Placeholder = {
  input: {
    source: "tabular",
    columns: {
      x: { role: "feature", kind: "numeric" },
      label: { role: "target", kind: "binaryLabel" },
    },
  },
  task: "binaryClassification",
  model: "tree",
  labels: ["あり", "なし"],
  split: "row",
  format: "native",
} as const;
const Tree = {
  preprocessing: "none",
  training: "treeSplit",
  metric: "accuracy",
  loss: "gini",
} as const;
const SharedDraft: LearningDraft = {
  ...Placeholder,
  selection: { ...Tree, optimizer: "inactive" },
};

export const LearningDraft = {
  /**
   * 組込みの初期値を展開する。
   * @param _template 選択したテンプレート
   * @returns 編集用の下書き
   */
  fromTemplate(_template: LearningTemplate): LearningDraft {
    return SharedDraft;
  },
  /**
   * 下書きから学習に渡す条件を組み立てる。
   * @param _draft 検査する下書き
   * @returns 実行設定、または入力や学習条件が適合しない理由
   */
  toExecutionSettings(
    _draft: LearningDraft,
  ): Result<ExecutionSettings, TrainingError> {
    return Result.ok({ ...Placeholder, ...Tree });
  },
} as const;
