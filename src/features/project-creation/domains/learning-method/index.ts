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

const Scaling = ["標準化", "最小最大変換", "なし"] as const;
const Binary = {
  task: "2クラス分類",
  preprocessing: Scaling,
  metric: ["正解率", "F1"],
} as const;
const Coefficients = {
  training: ["係数を学習"],
  optimizer: ["勾配降下法"],
} as const;
const Gradient = {
  loss: ["交差エントロピー"],
  optimizer: ["SGD", "Adam"],
} as const;
const ImageClassification = {
  ...Gradient,
  task: "画像分類",
  preprocessing: ["拡縮・余白・正規化"],
  metric: ["マクロF1", "対象クラスの再現率", "正解率"],
} as const;
const Generation = {
  ...Gradient,
  task: "文章生成",
  metric: ["検証損失", "Perplexity"],
} as const;
const Forecast = {
  task: "時系列予測",
  metric: ["MAE", "RMSE"],
  optimizer: [],
} as const;

const Models = {
  Neighbors: {
    ...Binary,
    model: "k近傍法",
    training: ["近傍の投票"],
    loss: [],
    optimizer: [],
  },
  Tree: {
    ...Binary,
    model: "決定木",
    training: ["木の分割"],
    loss: ["ジニ不純度"],
    optimizer: [],
  },
  Logistic: {
    ...Binary,
    ...Coefficients,
    model: "ロジスティック回帰",
    loss: ["二値交差エントロピー"],
  },
  Linear: {
    ...Coefficients,
    task: "回帰",
    model: "線形回帰",
    preprocessing: Scaling,
    loss: ["平均二乗誤差"],
    metric: ["RMSE"],
  },
  KMeans: {
    task: "クラスタリング",
    model: "k-means",
    preprocessing: Scaling,
    training: ["中心の反復更新"],
    loss: ["クラスタ内二乗和"],
    optimizer: [],
    metric: ["シルエット係数"],
  },
  Extractor: {
    ...ImageClassification,
    model: "特徴抽出器＋分類層",
    training: ["最終層だけを学習"],
  },
  Cnn: { ...ImageClassification, model: "小型CNN", training: ["ゼロから学習"] },
  Multiclass: {
    ...Coefficients,
    task: "文章分類",
    model: "多クラスロジスティック回帰",
    preprocessing: ["文字2-gram・TF-IDF", "文字3-gram・TF-IDF"],
    loss: Gradient.loss,
    metric: ["マクロF1", "正解率"],
  },
  Ridge: {
    ...Forecast,
    model: "リッジ回帰",
    preprocessing: ["過去の値・標準化"],
    training: Coefficients.training,
    loss: ["二乗誤差＋L2正則化"],
  },
  LastValue: {
    ...Forecast,
    model: "直近値",
    preprocessing: ["直近の観測値"],
    training: ["基準予測"],
    loss: [],
  },
  Whisper: {
    ...Gradient,
    task: "文字起こし",
    model: "Whisper",
    preprocessing: ["16 kHz・モノラル"],
    training: ["追加学習"],
    metric: ["文字誤り率（CER）"],
  },
  Gpt: {
    ...Generation,
    model: "小型GPT",
    preprocessing: ["訓練文書で語彙を作成"],
    training: ["ゼロから学習"],
  },
  Lora: {
    ...Generation,
    model: "基盤モデル＋LoRA",
    preprocessing: ["基盤モデルの語彙を使用"],
    training: ["差分の追加学習"],
    loss: ["回答と終了記号の交差エントロピー"],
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
  model: Model["model"] | "未検証";
}>;

/** 他の手法で選んだ値も含め、検査前の学習設定を表す。 */
export type TrainingSelection = {
  readonly [K in Setting]:
    | ElementOf<Model[K]>
    | "未検証"
    | WhenInactive<K, "対象外">;
};

type Choice<T> =
  | Readonly<{
      status: "変更可能";
      values: TwoOrMoreArray<T>;
      reason: "複数候補";
    }>
  | Readonly<{
      status: "固定";
      values: SingleElementArray<T>;
      reason: "単一候補";
    }>;

type Inactive = Readonly<{
  status: "対象外";
  reason: "損失なし" | "勾配更新なし";
}>;
type Unavailable =
  | Readonly<{ status: "未検証"; reason: "未検証の手法" }>
  | Readonly<{ status: "不適合"; reason: "タスク違い" }>;

/** 手法の適合状況と、設定ごとの選択肢と根拠。 */
export type MethodOptions =
  | Unavailable
  | (Readonly<{ status: "適合" }> & {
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
  | Readonly<{ status: "不適合"; reason: "入力形式違い" }>
  | Readonly<{ status: "不適合"; reason: "列の不備"; gaps: readonly TaskGap[] }>
  | Readonly<{ status: "不適合"; reason: "候補外"; setting: Setting }>
  | Readonly<{ status: "未検証"; reason: "未検証の設定"; setting: Setting }>;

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
    return { status: "固定", values, reason: "単一候補" };
  }
  return { status: "変更可能", values, reason: "複数候補" };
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
      return { status: "未検証", reason: "未検証の手法" };
    }
    const model = found.value;
    if (model.task !== method.task) {
      return { status: "不適合", reason: "タスク違い" };
    }
    return {
      status: "適合",
      preprocessing: choice(model.preprocessing),
      training: choice(model.training),
      loss:
        model.loss.length === 0
          ? { status: "対象外", reason: "損失なし" }
          : choice(model.loss),
      optimizer:
        model.optimizer.length === 0
          ? { status: "対象外", reason: "勾配更新なし" }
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
    if (options.status !== "適合") {
      return Result.err(options);
    }
    const candidate = Option.fromNullable(
      LearningInput.collectCandidates(input).find(
        ({ task }) => task === method.task,
      ),
    );
    if (!Option.isSome(candidate)) {
      return Result.err({ status: "不適合", reason: "入力形式違い" });
    }
    const { gaps } = candidate.value;
    if (gaps.length > 0) {
      return Result.err({ status: "不適合", reason: "列の不備", gaps });
    }

    const mismatch = Option.fromNullable(
      Settings.find((setting) => {
        const option = options[setting];
        if (option.status === "対象外") {
          return false;
        }
        return !option.values.some((value) => value === selection[setting]);
      }),
    );
    if (Option.isSome(mismatch)) {
      const setting = mismatch.value;
      if (selection[setting] === "未検証") {
        return Result.err({
          status: "未検証",
          reason: "未検証の設定",
          setting,
        });
      }
      return Result.err({ status: "不適合", reason: "候補外", setting });
    }

    return Result.ok({
      task: method.task,
      model: method.model,
      preprocessing: selection.preprocessing,
      training: selection.training,
      metric: selection.metric,
      ...(options.loss.status === "対象外" ? {} : { loss: selection.loss }),
      ...(options.optimizer.status === "対象外"
        ? {}
        : { optimizer: selection.optimizer }),
    } as TrainingPlan);
  },
} as const;
