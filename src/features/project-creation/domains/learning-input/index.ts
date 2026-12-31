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

type ColumnRequirement = Readonly<{
  role: ColumnRole;
  expected: ColumnKind | "ラベル" | "ID";
  count: "1列以上" | "1列" | "任意";
}>;

type TaskRule = Readonly<{
  task: LearningTask;
  requirements: readonly ColumnRequirement[];
}>;

const NumericFeatures = {
  role: "特徴量",
  expected: "数値",
  count: "1列以上",
} as const;
const TextBody = { role: "本文", expected: "文字列", count: "1列" } as const;
const ClassLabel = { role: "正解", expected: "ラベル", count: "1列" } as const;
const OptionalGroup = {
  role: "グループ",
  expected: "ID",
  count: "任意",
} as const;

const TaskRules: Readonly<Record<LearningSource, readonly TaskRule[]>> = {
  表データ: [
    {
      task: "2クラス分類",
      requirements: [
        NumericFeatures,
        { role: "正解", expected: "二値ラベル", count: "1列" },
      ],
    },
    {
      task: "回帰",
      requirements: [
        NumericFeatures,
        { role: "正解", expected: "数値", count: "1列" },
      ],
    },
    { task: "クラスタリング", requirements: [NumericFeatures] },
  ],
  画像: [
    {
      task: "画像分類",
      requirements: [
        { role: "画像パス", expected: "画像パス", count: "1列" },
        ClassLabel,
        OptionalGroup,
      ],
    },
  ],
  文章: [
    { task: "文章分類", requirements: [TextBody, ClassLabel, OptionalGroup] },
    { task: "文章生成", requirements: [TextBody] },
  ],
  時系列: [
    {
      task: "時系列予測",
      requirements: [
        { role: "日時", expected: "日時", count: "1列" },
        { role: "予測対象", expected: "数値", count: "1列" },
        { role: "系列ID", expected: "ID", count: "任意" },
      ],
    },
  ],
  音声: [
    {
      task: "文字起こし",
      requirements: [
        { role: "録音", expected: "録音", count: "1列" },
        { role: "正解文", expected: "文字列", count: "1列" },
        { role: "話者ID", expected: "ID", count: "1列" },
      ],
    },
  ],
};

/**
 * 列の型が役割の要求を満たすかを調べる。
 * @param kind 割り当てた列の型
 * @param expected タスクが要求する型
 * @returns 要求を満たすときに true
 */
function isCompatibleKind(
  kind: ColumnKind,
  expected: ColumnRequirement["expected"],
): boolean {
  if (expected === "ラベル") {
    return kind === "二値ラベル" || kind === "多クラスラベル";
  }
  if (expected === "ID") {
    return kind === "数値" || kind === "文字列";
  }
  return kind === expected;
}

/**
 * 一つの役割に割り当てた列の数と型を照合する。
 * @param columns 現在の列の割り当て
 * @returns 修正が必要な項目。条件を満たす場合は空配列
 */
function collectGaps(
  columns: readonly LearningInput["columns"][string][],
  { role, expected, count }: ColumnRequirement,
): readonly TaskGap[] {
  const assigned = columns.filter((column) => column.role === role);
  if (assigned.length === 0) {
    return count === "任意" ? [] : [{ reason: "不足", role, expected }];
  }

  const exceedsColumnLimit = count !== "1列以上" && assigned.length > 1;
  if (exceedsColumnLimit) {
    return [{ reason: "複数指定", role }];
  }

  if (assigned.some((column) => !isCompatibleKind(column.kind, expected))) {
    return [{ reason: "型違い", role, expected }];
  }

  return [];
}

export const LearningInput = {
  /**
   * 入力形式ごとの候補と各候補に足りない条件を返す。
   * @param input 入力の種類と現在の列の割り当て
   * @returns タスクごとの候補
   */
  collectCandidates(input: LearningInput): readonly TaskCandidate[] {
    const columns = Object.values(input.columns);
    return TaskRules[input.source].map(({ task, requirements }) => ({
      task,
      gaps: requirements.flatMap((requirement) =>
        collectGaps(columns, requirement),
      ),
    }));
  },
} as const;
