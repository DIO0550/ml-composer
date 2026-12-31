import type { ValueOf } from "@/types/ValueOf";

/** 学習に使う入力の種類。 */
export const LearningSources = {
  Tabular: "表データ",
  Image: "画像",
  Text: "文章",
  TimeSeries: "時系列",
  Audio: "音声",
} as const;

/** 候補の範囲を決める入力形式。 */
export type LearningSource = ValueOf<typeof LearningSources>;

/** 入力から選ぶ学習タスク。 */
export const LearningTasks = {
  BinaryClassification: "2クラス分類",
  Regression: "回帰",
  Clustering: "クラスタリング",
  ImageClassification: "画像分類",
  TextClassification: "文章分類",
  TextGeneration: "文章生成",
  Forecasting: "時系列予測",
  Transcription: "文字起こし",
} as const;

/** 列の割り当てを照合する対象。 */
export type LearningTask = ValueOf<typeof LearningTasks>;

/** 一つの列に割り当てる役割。 */
export const ColumnRoles = {
  Unassigned: "未割当",
  Identifier: "識別子",
  Feature: "特徴量",
  Target: "正解",
  Body: "本文",
  ImagePath: "画像パス",
  Group: "グループ",
  Timestamp: "日時",
  ForecastTarget: "予測対象",
  SeriesId: "系列ID",
  Recording: "録音",
  Transcript: "正解文",
  SpeakerId: "話者ID",
} as const;

/** 列に指定した用途。未割当も区別する。 */
export type ColumnRole = ValueOf<typeof ColumnRoles>;

/** 元データの検査で区別した列の型。 */
export const ColumnKinds = {
  Numeric: "数値",
  BinaryLabel: "二値ラベル",
  MulticlassLabel: "多クラスラベル",
  Text: "文字列",
  Timestamp: "日時",
  ImagePath: "画像パス",
  Recording: "録音",
} as const;

/** 役割との適合を調べるための列の型。 */
export type ColumnKind = ValueOf<typeof ColumnKinds>;

/** 入力の種類と列識別子ごとの役割・型。 */
export type LearningInput = Readonly<{
  source: LearningSource;
  columns: Readonly<
    Record<string, Readonly<{ role: ColumnRole; kind: ColumnKind }>>
  >;
}>;

/** タスクを選ぶために修正が必要な役割とその理由。 */
export type TaskGap =
  | Readonly<{
      reason: "不足" | "型違い";
      role: ColumnRole;
      expected: ColumnKind | "ラベル" | "ID";
    }>
  | Readonly<{ reason: "複数指定"; role: ColumnRole }>;

/** 入力形式に対応するタスク。解消すべき項目が空なら選択できる。 */
export type TaskCandidate = Readonly<{
  task: LearningTask;
  gaps: readonly TaskGap[];
}>;

export const LearningInput = {
  /**
   * 入力形式ごとの候補と各候補に足りない条件を返す。
   * @param _input 入力の種類と現在の列の割り当て
   * @returns タスクごとの候補
   */
  collectCandidates(_input: LearningInput): readonly TaskCandidate[] {
    return [];
  },
} as const;
