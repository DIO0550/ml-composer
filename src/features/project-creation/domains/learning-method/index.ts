import type { ElementOf } from "@/types/ElementOf";
import type { SingleElementArray } from "@/types/SingleElementArray";
import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import type { ValueOf } from "@/types/ValueOf";
import { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import {
  LearningInput,
  type LearningTask,
  type TaskGap,
} from "../learning-input";

const Scaling = ["standardize", "minMax", "none"] as const;
const Binary = {
  task: "binaryClassification",
  preprocessing: Scaling,
  metric: ["accuracy", "f1"],
} as const;
const Coefficients = {
  training: ["fitCoefficients"],
  optimizer: ["gradientDescent"],
} as const;
const Gradient = {
  loss: ["crossEntropy"],
  optimizer: ["sgd", "adam"],
} as const;
const ImageClassification = {
  ...Gradient,
  task: "imageClassification",
  preprocessing: ["resizePadNormalize"],
  metric: ["macroF1", "targetRecall", "accuracy"],
} as const;
const Generation = {
  ...Gradient,
  task: "textGeneration",
  metric: ["validationLoss", "perplexity"],
} as const;
const Forecast = {
  task: "forecasting",
  metric: ["mae", "rmse"],
  optimizer: [],
} as const;

const Models = {
  Neighbors: {
    ...Binary,
    model: "neighbors",
    training: ["neighborVote"],
    loss: [],
    optimizer: [],
  },
  Tree: {
    ...Binary,
    model: "tree",
    training: ["treeSplit"],
    loss: ["gini"],
    optimizer: [],
  },
  Logistic: {
    ...Binary,
    ...Coefficients,
    model: "logistic",
    loss: ["binaryCrossEntropy"],
  },
  Linear: {
    ...Coefficients,
    task: "regression",
    model: "linear",
    preprocessing: Scaling,
    loss: ["meanSquaredError"],
    metric: ["rmse"],
  },
  KMeans: {
    task: "clustering",
    model: "kMeans",
    preprocessing: Scaling,
    training: ["updateCenters"],
    loss: ["withinClusterSse"],
    optimizer: [],
    metric: ["silhouette"],
  },
  Extractor: {
    ...ImageClassification,
    model: "extractor",
    training: ["lastLayer"],
  },
  Cnn: { ...ImageClassification, model: "cnn", training: ["fromScratch"] },
  Multiclass: {
    ...Coefficients,
    task: "textClassification",
    model: "multiclass",
    preprocessing: ["bigramTfIdf", "trigramTfIdf"],
    loss: Gradient.loss,
    metric: ["macroF1", "accuracy"],
  },
  Ridge: {
    ...Forecast,
    model: "ridge",
    preprocessing: ["standardizeLags"],
    training: Coefficients.training,
    loss: ["l2SquaredError"],
  },
  LastValue: {
    ...Forecast,
    model: "lastValue",
    preprocessing: ["lastObservation"],
    training: ["baseline"],
    loss: [],
  },
  Whisper: {
    ...Gradient,
    task: "transcription",
    model: "whisper",
    preprocessing: ["mono16Khz"],
    training: ["fineTuning"],
    metric: ["characterErrorRate"],
  },
  Gpt: {
    ...Generation,
    model: "gpt",
    preprocessing: ["buildVocabulary"],
    training: ["fromScratch"],
  },
  Lora: {
    ...Generation,
    model: "lora",
    preprocessing: ["baseVocabulary"],
    training: ["fineTuneAdapters"],
    loss: ["responseCrossEntropy"],
  },
} as const;

type Model = ValueOf<typeof Models>;
type Setting = Exclude<keyof Model, "task" | "model">;

/** 候補が空になる手法がある項目にだけ、対象外を表す型を加える。 */
type WhenInactive<K extends Setting, T> = readonly [] extends Model[K]
  ? T
  : never;

/** タスクに対して検査する手法。未検証の手法も区別する。 */
export type LearningMethod = Readonly<{
  task: LearningTask;
  model: Model["model"] | "unverified";
}>;

/** 他の手法で選んだ値も含め、検査前の学習設定を表す。 */
export type TrainingSelection = {
  readonly [K in Setting]:
    | ElementOf<Model[K]>
    | "unverified"
    | WhenInactive<K, "inactive">;
};

type Choice<T> =
  | Readonly<{
      status: "editable";
      values: TwoOrMoreArray<T>;
      reason: "multipleChoices";
    }>
  | Readonly<{
      status: "fixed";
      values: SingleElementArray<T>;
      reason: "singleChoice";
    }>;

type Inactive = Readonly<{
  status: "inactive";
  reason: "noLoss" | "noGradient";
}>;
type Unavailable =
  | Readonly<{ status: "unverified"; reason: "unverifiedMethod" }>
  | Readonly<{ status: "incompatible"; reason: "taskMismatch" }>;

/** 手法の適合状況と、設定ごとの選択肢と根拠。 */
export type MethodOptions =
  | Unavailable
  | (Readonly<{ status: "compatible" }> & {
      readonly [K in Setting]:
        | Choice<ElementOf<Model[K]>>
        | WhenInactive<K, Inactive>;
    });

type Selected<M extends Model> = {
  readonly [K in keyof M as M[K] extends readonly []
    ? never
    : K]: M[K] extends readonly (infer V)[] ? V : M[K];
};

/** 手法に適合した値のみを持つ学習条件。 */
export type TrainingPlan = Selected<Model>;

/** 選択した手法や入力、個別の設定が学習に使えない原因。 */
export type TrainingError =
  | Unavailable
  | Readonly<{ status: "incompatible"; reason: "sourceMismatch" }>
  | Readonly<{
      status: "incompatible";
      reason: "invalidColumns";
      gaps: readonly TaskGap[];
    }>
  | Readonly<{
      status: "incompatible";
      reason: "unsupportedChoice";
      setting: Setting;
    }>
  | Readonly<{
      status: "unverified";
      reason: "unverifiedSetting";
      setting: Setting;
    }>;

/**
 * 選択肢が一つしかない設定を識別する。
 * @param values 手法に適合する候補
 * @returns 候補が一つなら true
 */
function isFixed<T>(
  values: Choice<T>["values"],
): values is SingleElementArray<T> {
  return values.length === 1;
}

/**
 * 候補の数から選択の余地を判定する。
 * @param values 手法に適合する候補
 * @returns 固定値または変更可能な候補
 */
function choice<T>(values: Choice<T>["values"]): Choice<T> {
  if (isFixed(values)) {
    return { status: "fixed", values, reason: "singleChoice" };
  }
  return { status: "editable", values, reason: "multipleChoices" };
}

const Settings = [
  "preprocessing",
  "training",
  "loss",
  "optimizer",
  "metric",
] as const satisfies readonly Setting[];

export const LearningMethod = {
  /**
   * タスクと手法に応じた設定の候補を返す。
   * @param method 検査するタスクと手法
   * @returns 設定ごとの候補、または選べない理由
   */
  collectOptions(method: LearningMethod): MethodOptions {
    const found = Option.fromNullable(
      Object.values(Models).find((model) => model.model === method.model),
    );
    if (!Option.isSome(found)) {
      return { status: "unverified", reason: "unverifiedMethod" };
    }
    const model = found.value;
    if (model.task !== method.task) {
      return { status: "incompatible", reason: "taskMismatch" };
    }
    return {
      status: "compatible",
      preprocessing: choice(model.preprocessing),
      training: choice(model.training),
      loss:
        model.loss.length === 0
          ? { status: "inactive", reason: "noLoss" }
          : choice(model.loss),
      optimizer:
        model.optimizer.length === 0
          ? { status: "inactive", reason: "noGradient" }
          : choice(model.optimizer),
      metric: choice(model.metric),
    };
  },
  /**
   * 入力と各設定を照合して学習条件を組み立てる。
   * @param method 選択したタスクと手法
   * @param input 列の役割と型を割り当てた入力
   * @param selection 検査前の設定
   * @returns 適合した学習条件、または学習を止める理由
   */
  toTrainingPlan(
    method: LearningMethod,
    input: LearningInput,
    selection: TrainingSelection,
  ): Result<TrainingPlan, TrainingError> {
    const options = LearningMethod.collectOptions(method);
    if (options.status !== "compatible") {
      return Result.err(options);
    }
    const candidate = Option.fromNullable(
      LearningInput.collectCandidates(input).find(
        ({ task }) => task === method.task,
      ),
    );
    if (!Option.isSome(candidate)) {
      return Result.err({ status: "incompatible", reason: "sourceMismatch" });
    }
    const { gaps } = candidate.value;
    if (gaps.length > 0) {
      return Result.err({
        status: "incompatible",
        reason: "invalidColumns",
        gaps,
      });
    }

    const mismatch = Option.fromNullable(
      Settings.find((setting) => {
        const option = options[setting];
        if (option.status === "inactive") {
          return false;
        }
        return !option.values.some((value) => value === selection[setting]);
      }),
    );
    if (Option.isSome(mismatch)) {
      const setting = mismatch.value;
      if (selection[setting] === "unverified") {
        return Result.err({
          status: "unverified",
          reason: "unverifiedSetting",
          setting,
        });
      }
      return Result.err({
        status: "incompatible",
        reason: "unsupportedChoice",
        setting,
      });
    }

    return Result.ok({
      task: method.task,
      model: method.model,
      preprocessing: selection.preprocessing,
      training: selection.training,
      metric: selection.metric,
      ...(options.loss.status === "inactive" ? {} : { loss: selection.loss }),
      ...(options.optimizer.status === "inactive"
        ? {}
        : { optimizer: selection.optimizer }),
    } as TrainingPlan);
  },
} as const;
