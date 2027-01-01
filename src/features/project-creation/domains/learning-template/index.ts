import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import type { ValueOf } from "@/types/ValueOf";
import { Option } from "@/utils/option";
import { DataSplits } from "../data-split";
import { LearningInput, LearningSources } from "../learning-input";
import { LearningMethod } from "../learning-method";
import {
  type Model,
  type ModelSelection,
  Models,
  TrainingSelection,
} from "../training-selection";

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

/** 希望する出力形式の候補。 */
export const OutputFormats = {
  Native: "native",
  CoreMl: "coreMl",
  Onnx: "onnx",
  SafeTensors: "safeTensors",
  Reuse: "reuse",
} as const;

/** 実験で選択する出力形式。 */
export type OutputFormat = ValueOf<typeof OutputFormats>;

/** 時系列予測の観測間隔。 */
export const ForecastIntervals = { Day: "day", Hour: "hour" } as const;

/** 予測で選択する観測間隔。 */
export type ForecastInterval = ValueOf<typeof ForecastIntervals>;

/** 時系列予測の値域。 */
export const ForecastRanges = {
  Nonnegative: "nonnegative",
  Signed: "signed",
} as const;

/** 予測で選択する値域。 */
export type ForecastRange = ValueOf<typeof ForecastRanges>;

/**
 * 一つの手法からタスクと学習設定を組み立てる。
 * @param selection 手法と複数候補のある項目の初期値
 * @returns タスク、手法と編集用の学習設定
 */
function initialTraining<S extends ModelSelection>(...selection: S) {
  return {
    ...LearningMethod.fromModel<S[0]>(selection[0]),
    selection: TrainingSelection.fromModel(...selection),
  } as const;
}

/**
 * 本文と正解ラベルにグループ列を添えた文章分類の初期値を作る。
 * @returns 文字2-gramを使う文章分類の初期値
 */
function textClassification({
  group,
  labels,
  format,
}: Readonly<{
  group: string;
  labels: TwoOrMoreArray<string>;
  format: OutputFormat;
}>) {
  return {
    input: LearningInput.create(LearningSources.Text, {
      text: { role: "body", kind: "text" },
      label: { role: "target", kind: "multiclassLabel" },
      [group]: { role: "group", kind: "text" },
    }),
    ...initialTraining(Models.Multiclass, {
      preprocessing: "bigramTfIdf",
      metric: "macroF1",
    }),
    labels,
    split: DataSplits.GroupWithDuplicates,
    format,
  } as const;
}

/**
 * 文書単位で分割し、検証損失で比較する文章生成の初期値を作る。
 * @param column 本文の列識別子
 * @param selection 文章生成に使う手法と選択値
 * @returns 選択した手法と入力元に対応する初期値
 */
function generation(
  column: string,
  ...selection: ModelSelection<Extract<Model, { task: "textGeneration" }>>
) {
  return {
    input: LearningInput.create(LearningSources.Text, {
      [column]: { role: "body", kind: "text" },
    }),
    ...initialTraining(...selection),
    split: DataSplits.Document,
    format: OutputFormats.Native,
  } as const;
}

const GenerationChoices = {
  metric: "validationLoss",
  optimizer: "sgd",
} as const;

export const LearningTemplate = {
  /**
   * 組込みテンプレートの入力、学習条件と出力形式を展開する。
   * @param template 選択したテンプレート
   * @returns 編集用の初期値
   */
  toInitialValues(template: LearningTemplate) {
    switch (template) {
      case LearningTemplates.Inspection:
        return {
          input: LearningInput.create(LearningSources.Image, {
            path: { role: "imagePath", kind: "imagePath" },
            label: { role: "target", kind: "binaryLabel" },
            part_id: { role: "group", kind: "text" },
          }),
          ...initialTraining(Models.Extractor, {
            metric: "targetRecall",
            optimizer: "adam",
          }),
          labels: ["正常", "傷あり"],
          targetLabel: Option.some("傷あり"),
          split: DataSplits.GroupWithDuplicates,
          format: OutputFormats.Native,
        } as const;
      case LearningTemplates.Inquiry:
        return textClassification({
          group: "thread_id",
          labels: ["配送", "請求", "返品"],
          format: OutputFormats.Native,
        });
      case LearningTemplates.Sales:
        return {
          input: LearningInput.create(LearningSources.TimeSeries, {
            date: { role: "timestamp", kind: "timestamp" },
            units: { role: "forecastTarget", kind: "numeric" },
            series_id: { role: "seriesId", kind: "text" },
          }),
          ...initialTraining(Models.Ridge, { metric: "mae" }),
          interval: ForecastIntervals.Day,
          range: ForecastRanges.Nonnegative,
          split: DataSplits.Chronological,
          format: OutputFormats.Native,
        } as const;
      case LearningTemplates.SeasoningOcr:
        return textClassification({
          group: "product_id",
          labels: ["商品名", "メーカー名", "内容量", "宣伝文", "日付"],
          format: OutputFormats.CoreMl,
        });
      case LearningTemplates.Meeting:
      case LearningTemplates.Transcription:
        return {
          input: LearningInput.create(LearningSources.Audio, {
            file: { role: "recording", kind: "recording" },
            text: { role: "transcript", kind: "text" },
            speaker_id: { role: "speakerId", kind: "text" },
          }),
          ...initialTraining(Models.Whisper, { optimizer: "sgd" }),
          split: DataSplits.Speaker,
          format: OutputFormats.Native,
        } as const;
      case LearningTemplates.Neighbors:
        return {
          input: LearningInput.create(LearningSources.Tabular, {
            x1: { role: "feature", kind: "numeric" },
            x2: { role: "feature", kind: "numeric" },
            label: { role: "target", kind: "binaryLabel" },
          }),
          ...initialTraining(Models.Neighbors, {
            preprocessing: "none",
            metric: "accuracy",
          }),
          split: DataSplits.FixedSample,
          labels: ["A", "B"],
          k: 5,
          format: OutputFormats.Reuse,
        } as const;
      case LearningTemplates.Gpt:
        return generation("corpus.txt", Models.Gpt, GenerationChoices);
      case LearningTemplates.Lora:
        return generation("dialogue.jsonl", Models.Lora, GenerationChoices);
    }
  },
} as const;
