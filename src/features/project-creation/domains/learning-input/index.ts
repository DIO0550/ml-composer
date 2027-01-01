import type { ValueOf } from "@/types/ValueOf";

/** 学習に使う入力の種類。 */
export const LearningSources = {
  Tabular: "tabular",
  Image: "image",
  Text: "text",
  TimeSeries: "timeSeries",
  Audio: "audio",
} as const;

/** 候補の範囲を決める入力形式。 */
export type LearningSource = ValueOf<typeof LearningSources>;

/** 入力から選ぶ学習タスク。 */
export const LearningTasks = {
  BinaryClassification: "binaryClassification",
  Regression: "regression",
  Clustering: "clustering",
  ImageClassification: "imageClassification",
  TextClassification: "textClassification",
  TextGeneration: "textGeneration",
  Forecasting: "forecasting",
  Transcription: "transcription",
} as const;

/** 列の割り当てを照合する対象。 */
export type LearningTask = ValueOf<typeof LearningTasks>;

/** 一つの列に割り当てる役割。 */
export const ColumnRoles = {
  Unassigned: "unassigned",
  Identifier: "identifier",
  Feature: "feature",
  Target: "target",
  Body: "body",
  ImagePath: "imagePath",
  Group: "group",
  Timestamp: "timestamp",
  ForecastTarget: "forecastTarget",
  SeriesId: "seriesId",
  Recording: "recording",
  Transcript: "transcript",
  SpeakerId: "speakerId",
} as const;

/** 列に指定した用途。未割当も区別する。 */
export type ColumnRole = ValueOf<typeof ColumnRoles>;

/** 元データの検査で区別した列の型。 */
export const ColumnKinds = {
  Numeric: "numeric",
  BinaryLabel: "binaryLabel",
  MulticlassLabel: "multiclassLabel",
  Text: "text",
  Timestamp: "timestamp",
  ImagePath: "imagePath",
  Recording: "recording",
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
      reason: "missing" | "typeMismatch";
      role: ColumnRole;
      expected: ColumnKind | "label" | "id";
    }>
  | Readonly<{ reason: "multiple"; role: ColumnRole }>;

/** 入力形式に対応するタスク。解消すべき項目が空なら選択できる。 */
export type TaskCandidate = Readonly<{
  task: LearningTask;
  gaps: readonly TaskGap[];
}>;

type ColumnRequirement = Readonly<{
  role: ColumnRole;
  expected: ColumnKind | "label" | "id";
  count: "oneOrMore" | "one" | "optional";
}>;

type TaskRule = Readonly<{
  task: LearningTask;
  requirements: readonly ColumnRequirement[];
}>;

const NumericFeatures = {
  role: "feature",
  expected: "numeric",
  count: "oneOrMore",
} as const;
const TextBody = { role: "body", expected: "text", count: "one" } as const;
const ClassLabel = { role: "target", expected: "label", count: "one" } as const;
const OptionalGroup = {
  role: "group",
  expected: "id",
  count: "optional",
} as const;

const TaskRules: Readonly<Record<LearningSource, readonly TaskRule[]>> = {
  tabular: [
    {
      task: "binaryClassification",
      requirements: [
        NumericFeatures,
        { role: "target", expected: "binaryLabel", count: "one" },
      ],
    },
    {
      task: "regression",
      requirements: [
        NumericFeatures,
        { role: "target", expected: "numeric", count: "one" },
      ],
    },
    { task: "clustering", requirements: [NumericFeatures] },
  ],
  image: [
    {
      task: "imageClassification",
      requirements: [
        { role: "imagePath", expected: "imagePath", count: "one" },
        ClassLabel,
        OptionalGroup,
      ],
    },
  ],
  text: [
    {
      task: "textClassification",
      requirements: [TextBody, ClassLabel, OptionalGroup],
    },
    { task: "textGeneration", requirements: [TextBody] },
  ],
  timeSeries: [
    {
      task: "forecasting",
      requirements: [
        { role: "timestamp", expected: "timestamp", count: "one" },
        { role: "forecastTarget", expected: "numeric", count: "one" },
        { role: "seriesId", expected: "id", count: "optional" },
      ],
    },
  ],
  audio: [
    {
      task: "transcription",
      requirements: [
        { role: "recording", expected: "recording", count: "one" },
        { role: "transcript", expected: "text", count: "one" },
        { role: "speakerId", expected: "id", count: "one" },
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
  if (expected === "label") {
    return kind === "binaryLabel" || kind === "multiclassLabel";
  }
  if (expected === "id") {
    return kind === "numeric" || kind === "text";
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
    return count === "optional" ? [] : [{ reason: "missing", role, expected }];
  }

  const exceedsColumnLimit = count !== "oneOrMore" && assigned.length > 1;
  if (exceedsColumnLimit) {
    return [{ reason: "multiple", role }];
  }

  if (assigned.some((column) => !isCompatibleKind(column.kind, expected))) {
    return [{ reason: "typeMismatch", role, expected }];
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
