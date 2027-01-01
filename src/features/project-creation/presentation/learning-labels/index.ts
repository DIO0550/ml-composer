import type {
  ColumnRequirement,
  ColumnRole,
  TaskGap,
} from "../../domains/column-assignment";
import type { DataSplit } from "../../domains/data-split";
import type { ExecutionError } from "../../domains/learning-draft";
import type {
  LearningSource,
  LearningTask,
} from "../../domains/learning-input";
import type {
  LearningMethod,
  MethodOptions,
} from "../../domains/learning-method";
import type {
  ForecastInterval,
  ForecastRange,
  LearningTemplate,
  OutputFormat,
} from "../../domains/learning-template";
import type {
  TrainingOptions,
  TrainingSelection,
} from "../../domains/training-selection";

/** 入力形式ごとの表示名。 */
export const LearningSourceLabels = {
  tabular: "表データ",
  image: "画像",
  text: "文章",
  timeSeries: "時系列",
  audio: "音声",
} as const satisfies Record<LearningSource, string>;

/** 学習タスクの表示名。 */
export const LearningTaskLabels = {
  binaryClassification: "2クラス分類",
  regression: "回帰",
  clustering: "クラスタリング",
  imageClassification: "画像分類",
  textClassification: "文章分類",
  textGeneration: "文章生成",
  forecasting: "時系列予測",
  transcription: "文字起こし",
} as const satisfies Record<LearningTask, string>;

/** 列の役割の表示名。 */
export const ColumnRoleLabels = {
  unassigned: "未割当",
  identifier: "識別子",
  feature: "特徴量",
  target: "正解",
  body: "本文",
  imagePath: "画像パス",
  group: "グループ",
  timestamp: "日時",
  forecastTarget: "予測対象",
  seriesId: "系列ID",
  recording: "録音",
  transcript: "正解文",
  speakerId: "話者ID",
} as const satisfies Record<ColumnRole, string>;

/** 列の型とタスクが要求する型の表示名。 */
export const ColumnKindLabels = {
  numeric: "数値",
  binaryLabel: "二値ラベル",
  multiclassLabel: "多クラスラベル",
  text: "文字列",
  timestamp: "日時",
  imagePath: "画像パス",
  recording: "録音",
  label: "ラベル",
  id: "ID",
} as const satisfies Record<ColumnRequirement["expected"], string>;

/** 役割ごとに要求される列数の表示名。 */
export const ColumnCountLabels = {
  oneOrMore: "1列以上",
  one: "1列",
  optional: "任意",
} as const satisfies Record<ColumnRequirement["count"], string>;

/** 列の割り当てを修正する理由。 */
export const TaskGapReasonLabels = {
  missing: "不足",
  typeMismatch: "型違い",
  multiple: "複数指定",
} as const satisfies Record<TaskGap["reason"], string>;

/** 分割方針の表示名。 */
export const DataSplitLabels = {
  row: "行単位",
  fixedSample: "固定標本",
  groupWithDuplicates: "グループと重複",
  duplicates: "重複",
  chronological: "時系列順",
  speaker: "話者単位",
  document: "文書単位",
} as const satisfies Record<DataSplit, string>;

/** 組込みテンプレートの表示名。 */
export const LearningTemplateLabels = {
  inspection: "部品検査",
  inquiry: "問い合わせの振り分け",
  sales: "販売予測",
  seasoningOcr: "調味料OCR",
  meeting: "会議録",
  neighbors: "k近傍法",
  transcription: "文字起こし",
  gpt: "小型GPT",
  lora: "LoRA",
} as const satisfies Record<LearningTemplate, string>;

/** 出力形式の表示名。 */
export const OutputFormatLabels = {
  native: "独自形式",
  coreMl: "Core ML",
  onnx: "ONNX",
  safeTensors: "SafeTensors",
  reuse: "実験内で再利用",
} as const satisfies Record<OutputFormat, string>;

/** 観測間隔の表示名。 */
export const ForecastIntervalLabels = {
  day: "日",
  hour: "時間",
} as const satisfies Record<ForecastInterval, string>;

/** 予測値の範囲の表示名。 */
export const ForecastRangeLabels = {
  nonnegative: "非負",
  signed: "負値あり",
} as const satisfies Record<ForecastRange, string>;

/** 手法と学習条件の適合状況。 */
export const CompatibilityLabels = {
  compatible: "適合",
  incompatible: "不適合",
  unverified: "未検証",
} as const satisfies Record<
  MethodOptions["status"] | ExecutionError["status"],
  string
>;

/** 実行設定を確定できない理由。 */
export const ExecutionReasonLabels = {
  unverifiedMethod: "未検証の手法",
  taskMismatch: "タスク違い",
  sourceMismatch: "入力形式違い",
  invalidColumns: "列の不備",
  unsupportedChoice: "候補外",
  unverifiedSetting: "未検証の設定",
  groupSplitMismatch: "グループ列と分割の不一致",
  invalidClassLabels: "分類ラベルの不備",
  invalidTargetLabel: "対象ラベルの不備",
  invalidNeighborCount: "近傍数の不備",
} as const satisfies Record<ExecutionError["reason"], string>;

type SettingOption = TrainingOptions[keyof TrainingSelection];

/** 設定ごとの選択可否。 */
export const ChoiceStatusLabels = {
  editable: "変更可能",
  fixed: "固定",
  inactive: "対象外",
} as const satisfies Record<SettingOption["status"], string>;

/** 選択可否の理由。 */
export const ChoiceReasonLabels = {
  multipleChoices: "複数候補",
  singleChoice: "単一候補",
  noLoss: "損失なし",
  noGradient: "勾配更新なし",
} as const satisfies Record<SettingOption["reason"], string>;

const Unverified = { unverified: CompatibilityLabels.unverified } as const;
const Inactive = { inactive: ChoiceStatusLabels.inactive } as const;

/** モデルの表示名。 */
export const ModelLabels = {
  ...Unverified,
  neighbors: "k近傍法",
  tree: "決定木",
  logistic: "ロジスティック回帰",
  linear: "線形回帰",
  kMeans: "k-means",
  extractor: "特徴抽出器＋分類層",
  cnn: "小型CNN",
  multiclass: "多クラスロジスティック回帰",
  ridge: "リッジ回帰",
  lastValue: "直近値",
  whisper: "Whisper",
  gpt: "小型GPT",
  lora: "基盤モデル＋LoRA",
} as const satisfies Record<LearningMethod["model"], string>;

/** 学習設定の項目名。 */
export const TrainingSettingLabels = {
  preprocessing: "前処理",
  training: "学習方法",
  loss: "損失・目的関数",
  optimizer: "最適化手法",
  metric: "採用順位に使う指標",
} as const satisfies Record<keyof TrainingSelection, string>;

/** 各項目の選択値に対応する表示名。 */
export const TrainingSelectionLabels = {
  preprocessing: {
    ...Unverified,
    standardize: "標準化",
    minMax: "最小最大変換",
    none: "なし",
    resizePadNormalize: "拡縮・余白・正規化",
    bigramTfIdf: "文字2-gram・TF-IDF",
    trigramTfIdf: "文字3-gram・TF-IDF",
    standardizeLags: "過去の値・標準化",
    lastObservation: "直近の観測値",
    mono16Khz: "16 kHz・モノラル",
    buildVocabulary: "訓練文書で語彙を作成",
    baseVocabulary: "基盤モデルの語彙を使用",
  },
  training: {
    ...Unverified,
    fitCoefficients: "係数を学習",
    neighborVote: "近傍の投票",
    treeSplit: "木の分割",
    updateCenters: "中心の反復更新",
    lastLayer: "最終層だけを学習",
    fromScratch: "ゼロから学習",
    baseline: "基準予測",
    fineTuning: "追加学習",
    fineTuneAdapters: "差分の追加学習",
  },
  loss: {
    ...Unverified,
    ...Inactive,
    crossEntropy: "交差エントロピー",
    gini: "ジニ不純度",
    binaryCrossEntropy: "二値交差エントロピー",
    meanSquaredError: "平均二乗誤差",
    withinClusterSse: "クラスタ内二乗和",
    l2SquaredError: "二乗誤差＋L2正則化",
    responseCrossEntropy: "回答と終了記号の交差エントロピー",
  },
  optimizer: {
    ...Unverified,
    ...Inactive,
    gradientDescent: "勾配降下法",
    sgd: "SGD",
    adam: "Adam",
  },
  metric: {
    ...Unverified,
    accuracy: "正解率",
    f1: "F1",
    macroF1: "マクロF1",
    targetRecall: "対象クラスの再現率",
    validationLoss: "検証損失",
    perplexity: "Perplexity",
    mae: "MAE",
    rmse: "RMSE",
    silhouette: "シルエット係数",
    characterErrorRate: "文字誤り率（CER）",
  },
} as const satisfies {
  [K in keyof TrainingSelection]: Record<TrainingSelection[K], string>;
};
