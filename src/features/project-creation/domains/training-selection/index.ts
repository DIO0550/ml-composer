import type { ElementOf } from "@/types/ElementOf";
import type { SingleElementArray } from "@/types/SingleElementArray";
import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import type { ValueOf } from "@/types/ValueOf";
import { Option } from "@/utils/option";
import { Result } from "@/utils/result";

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

/** 手法ごとのタスクと学習設定の候補。 */
export const Models = {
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

/** 一つの手法と、その手法で使える候補の組。 */
export type Model = ValueOf<typeof Models>;
type Setting = Exclude<keyof Model, "task" | "model">;

/** 候補が空になる手法がある項目にだけ、対象外を表す型を加える。 */
type WhenInactive<K extends Setting, T> = readonly [] extends Model[K]
  ? T
  : never;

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

/** 手法に適合する各設定の候補。 */
export type TrainingOptions = Readonly<{ status: "compatible" }> & {
  readonly [K in Setting]:
    | Choice<ElementOf<Model[K]>>
    | WhenInactive<K, Inactive>;
};

type Selected<M extends Model> = {
  readonly [K in keyof M as M[K] extends readonly []
    ? never
    : K]: M[K] extends readonly (infer V)[] ? V : M[K];
};

/** 手法に適合した値のみを持つ学習条件。 */
export type TrainingPlan = Selected<Model>;

/** 手法の候補で選択値を確定できない原因。 */
export type SelectionError =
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

/** 候補が複数ある項目で指定する初期値。 */
type ModelChoices<M extends Model> = {
  readonly [K in Setting as M[K] extends TwoOrMoreArray<unknown>
    ? K
    : never]: ElementOf<M[K]>;
};

/** 手法に対応する項目と候補だけを選択できる引数の組。 */
export type ModelSelection<M extends Model = Model> = M extends Model
  ? [model: M, choices: ModelChoices<M>]
  : never;

export const TrainingSelection = {
  /**
   * 手法ごとの候補から編集用の選択値を組み立てる。
   * @param model 候補を持つ手法
   * @param choices 複数候補のある項目の選択値
   * @returns 候補のない項目には対象外を指定した学習設定
   */
  fromModel(...[model, choices]: ModelSelection): TrainingSelection {
    const selected: Partial<TrainingSelection> = choices;
    return Object.fromEntries(
      Settings.map((setting) => {
        const values = model[setting];
        const value =
          values.length > 1 ? selected[setting] : (values[0] ?? "inactive");
        return [setting, value];
      }),
    ) as TrainingSelection;
  },
  /**
   * 手法の設定ごとに候補数と対象外の理由を求める。
   * @param model 候補を持つ手法
   * @returns 設定ごとの選択肢
   */
  collectOptions(model: Model): TrainingOptions {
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
   * 手法の候補に照らして選択値を検査し、対象外の項目を除く。
   * @param selection 検査前の設定
   * @param model 学習に使う手法と候補
   * @returns 適合した学習条件、または候補外・未検証の設定
   */
  toTrainingPlan(
    selection: TrainingSelection,
    model: Model,
  ): Result<TrainingPlan, SelectionError> {
    const options = TrainingSelection.collectOptions(model);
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
      task: model.task,
      model: model.model,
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
