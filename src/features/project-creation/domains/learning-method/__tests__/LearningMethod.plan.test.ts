import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { LearningMethod, type TrainingSelection } from "../index";

const Features = { 気温: { role: "feature", kind: "numeric" } } as const;
const Table = {
  source: "tabular",
  columns: { ...Features, 降雨: { role: "target", kind: "binaryLabel" } },
} as const;
const Logistic = { task: "binaryClassification", model: "logistic" } as const;
const Binary = {
  preprocessing: "minMax",
  training: "fitCoefficients",
  loss: "binaryCrossEntropy",
  optimizer: "gradientDescent",
  metric: "f1",
} as const;

test("近傍法では以前の損失と最適化を学習条件から除く", () => {
  const method = { task: "binaryClassification", model: "neighbors" } as const;
  const selection = { ...Binary, training: "neighborVote" } as const;
  expect(LearningMethod.toTrainingPlan(method, Table, selection)).toStrictEqual(
    Result.ok({
      ...method,
      preprocessing: "minMax",
      training: "neighborVote",
      metric: "f1",
    }),
  );
});

test("ロジスティック回帰では勾配降下法を学習条件に残す", () => {
  expect(LearningMethod.toTrainingPlan(Logistic, Table, Binary)).toEqual(
    Result.ok({ ...Logistic, ...Binary }),
  );
});

test("画像分類で選んだAdamと対象クラスの再現率を使う", () => {
  const method = { task: "imageClassification", model: "extractor" } as const;
  const selection = {
    preprocessing: "resizePadNormalize",
    training: "lastLayer",
    loss: "crossEntropy",
    optimizer: "adam",
    metric: "targetRecall",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      {
        source: "image",
        columns: {
          写真: { role: "imagePath", kind: "imagePath" },
          花: { role: "target", kind: "multiclassLabel" },
        },
      },
      selection,
    ),
  ).toEqual(Result.ok({ ...method, ...selection }));
});

test.for([
  ["gpt", "buildVocabulary", "fromScratch", "crossEntropy"],
  ["lora", "baseVocabulary", "fineTuneAdapters", "responseCrossEntropy"],
] as const)("%sの学習方法に合う語彙と損失を使う", ([
  model,
  preprocessing,
  training,
  loss,
]) => {
  const method = { task: "textGeneration", model } as const;
  const selection = {
    preprocessing,
    training,
    loss,
    optimizer: "sgd",
    metric: "perplexity",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      { source: "text", columns: { 原稿: { role: "body", kind: "text" } } },
      selection,
    ),
  ).toEqual(Result.ok({ ...method, ...selection }));
});

test.each([
  ["metric", "rmse"],
  ["preprocessing", "baseVocabulary"],
  ["training", "neighborVote"],
  ["loss", "meanSquaredError"],
  ["optimizer", "adam"],
  ["optimizer", "inactive"],
] as const)("二値分類の%sに候補外の%sを指定すると実行できない", (setting, value) => {
  const selection: TrainingSelection = { ...Binary, [setting]: value };
  expect(LearningMethod.toTrainingPlan(Logistic, Table, selection)).toEqual(
    Result.err({
      status: "incompatible",
      reason: "unsupportedChoice",
      setting,
    }),
  );
});

test("未検証の前処理では既知の手法でも実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(Logistic, Table, {
      ...Binary,
      preprocessing: "unverified",
    }),
  ).toEqual(
    Result.err({
      status: "unverified",
      reason: "unverifiedSetting",
      setting: "preprocessing",
    }),
  );
});

test("未検証の手法では実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      { ...Logistic, model: "unverified" },
      Table,
      Binary,
    ),
  ).toEqual(Result.err({ status: "unverified", reason: "unverifiedMethod" }));
});

test("分類に回帰専用の手法を使うと実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      { ...Logistic, model: "linear" },
      Table,
      Binary,
    ),
  ).toEqual(Result.err({ status: "incompatible", reason: "taskMismatch" }));
});

test("入力形式に分類タスクがなければ実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      Logistic,
      { source: "audio", columns: {} },
      Binary,
    ),
  ).toEqual(Result.err({ status: "incompatible", reason: "sourceMismatch" }));
});

test("二値の正解列がない表では不足した役割が分かる", () => {
  expect(
    LearningMethod.toTrainingPlan(
      Logistic,
      { source: "tabular", columns: Features },
      Binary,
    ),
  ).toEqual(
    Result.err({
      status: "incompatible",
      reason: "invalidColumns",
      gaps: [{ reason: "missing", role: "target", expected: "binaryLabel" }],
    }),
  );
});

test("正解列のない表のk-meansではクラスタ内二乗和を残し以前の最適化だけを除く", () => {
  const method = { task: "clustering", model: "kMeans" } as const;
  const settings = {
    preprocessing: "standardize",
    training: "updateCenters",
    loss: "withinClusterSse",
    metric: "silhouette",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      { source: "tabular", columns: Features },
      { ...settings, optimizer: "gradientDescent" },
    ),
  ).toStrictEqual(Result.ok({ ...method, ...settings }));
});
