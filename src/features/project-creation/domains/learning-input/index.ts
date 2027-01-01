import type { ValueOf } from "@/types/ValueOf";
import {
  ColumnAssignment,
  type ColumnRequirement,
  type TaskGap,
} from "../column-assignment";

export {
  type ColumnKind,
  ColumnKinds,
  type ColumnRole,
  ColumnRoles,
  type TaskGap,
} from "../column-assignment";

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

/** 入力の種類と列識別子ごとの役割・型。 */
export type LearningInput = Readonly<{
  source: LearningSource;
  columns: ColumnAssignment;
}>;

/** 入力形式に対応するタスク。解消すべき項目が空なら選択できる。 */
export type TaskCandidate = Readonly<{
  task: LearningTask;
  gaps: readonly TaskGap[];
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

export const LearningInput = {
  /**
   * 入力形式と列の割り当てを組み合わせる。
   * @param source 入力の種類
   * @param columns 列識別子ごとの役割と型
   * @returns 学習に使う情報に絞った入力
   */
  create(source: LearningSource, columns: ColumnAssignment): LearningInput {
    return { source, columns: ColumnAssignment.create(columns) };
  },
  /**
   * グループ単位の分割に使う列があるかを調べる。
   * @param input 学習に使う入力
   * @returns グループの役割が割り当てられていれば true
   */
  hasGroup(input: LearningInput): boolean {
    return Object.values(input.columns).some(({ role }) => role === "group");
  },
  /**
   * 入力形式ごとの候補と各候補に足りない条件を返す。
   * @param input 入力の種類と現在の列の割り当て
   * @returns タスクごとの候補
   */
  collectCandidates(input: LearningInput): readonly TaskCandidate[] {
    const columns = Object.values(input.columns);
    return TaskRules[input.source].map(({ task, requirements }) => ({
      task,
      gaps: ColumnAssignment.collectGaps(columns, requirements),
    }));
  },
} as const;
