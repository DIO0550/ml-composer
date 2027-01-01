import { expect, test } from "vitest";
import {
  ChoiceReasonLabels,
  ChoiceStatusLabels,
  ColumnCountLabels,
  ColumnKindLabels,
  ColumnRoleLabels,
  CompatibilityLabels,
  DataSplitLabels,
  ExecutionReasonLabels,
  ForecastIntervalLabels,
  ForecastRangeLabels,
  LearningSourceLabels,
  LearningTaskLabels,
  LearningTemplateLabels,
  ModelLabels,
  OutputFormatLabels,
  TaskGapReasonLabels,
  TrainingSelectionLabels,
  TrainingSettingLabels,
} from "../index";

test("同じ text でも入力形式と列型で表示名が異なる", () => {
  expect(LearningSourceLabels.text).toBe("文章");
  expect(ColumnKindLabels.text).toBe("文字列");
});

test("列の不備を役割・必要な型と列数・理由で表示できる", () => {
  expect(ColumnRoleLabels.target).toBe("正解");
  expect(ColumnKindLabels.label).toBe("ラベル");
  expect(ColumnCountLabels.one).toBe("1列");
  expect(TaskGapReasonLabels.typeMismatch).toBe("型違い");
});

test("同じ lora でもテンプレートとモデルで表示名が異なる", () => {
  expect(LearningTemplateLabels.lora).toBe("LoRA");
  expect(ModelLabels.lora).toBe("基盤モデル＋LoRA");
});

test("時系列予測の分割・観測間隔・値域を日本語で表示できる", () => {
  expect(LearningTaskLabels.forecasting).toBe("時系列予測");
  expect(DataSplitLabels.chronological).toBe("時系列順");
  expect(ForecastIntervalLabels.hour).toBe("時間");
  expect(ForecastRangeLabels.signed).toBe("負値あり");
});

test("不適合の状態と分類ラベルの不備を区別して表示できる", () => {
  expect(CompatibilityLabels.incompatible).toBe("不適合");
  expect(ExecutionReasonLabels.invalidClassLabels).toBe("分類ラベルの不備");
});

test("勾配更新がない場合は最適化が対象外となる理由を表示できる", () => {
  expect(TrainingSettingLabels.optimizer).toBe("最適化手法");
  expect(ChoiceStatusLabels.inactive).toBe("対象外");
  expect(ChoiceReasonLabels.noGradient).toBe("勾配更新なし");
});

test("設定の未検証・対象外と前処理なしを区別して表示できる", () => {
  expect(TrainingSelectionLabels.metric.unverified).toBe("未検証");
  expect(TrainingSelectionLabels.loss.inactive).toBe("対象外");
  expect(TrainingSelectionLabels.preprocessing.none).toBe("なし");
});

test("文字起こしの学習方法と評価指標を日本語で表示できる", () => {
  expect(TrainingSelectionLabels.training.fineTuning).toBe("追加学習");
  expect(TrainingSelectionLabels.metric.characterErrorRate).toBe(
    "文字誤り率（CER）",
  );
});

test("英字の表示名では大文字・空白・ハイフンを保つ", () => {
  expect(ModelLabels.kMeans).toBe("k-means");
  expect(TrainingSelectionLabels.optimizer.sgd).toBe("SGD");
  expect(OutputFormatLabels.coreMl).toBe("Core ML");
});

test("設定の変更可能・固定・対象外を区別して表示できる", () => {
  expect(ChoiceStatusLabels).toEqual({
    editable: "変更可能",
    fixed: "固定",
    inactive: "対象外",
  });
});

test("学習タスクの識別子を画面の日本語名に対応付ける", () => {
  expect(LearningTaskLabels).toEqual({
    binaryClassification: "2クラス分類",
    regression: "回帰",
    clustering: "クラスタリング",
    imageClassification: "画像分類",
    textClassification: "文章分類",
    textGeneration: "文章生成",
    forecasting: "時系列予測",
    transcription: "文字起こし",
  });
});
