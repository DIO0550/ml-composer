import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { LearningMethod, type TrainingSelection } from "../index";

const Features = { 気温: { role: "特徴量", kind: "数値" } } as const;
const Table = {
  source: "表データ",
  columns: { ...Features, 降雨: { role: "正解", kind: "二値ラベル" } },
} as const;
const Logistic = { task: "2クラス分類", model: "ロジスティック回帰" } as const;
const Binary = {
  preprocessing: "最小最大変換",
  training: "係数を学習",
  loss: "二値交差エントロピー",
  optimizer: "勾配降下法",
  metric: "F1",
} as const;

test("近傍法では以前の損失と最適化を学習条件から除く", () => {
  const method = { task: "2クラス分類", model: "k近傍法" } as const;
  const selection = { ...Binary, training: "近傍の投票" } as const;
  expect(LearningMethod.toTrainingPlan(method, Table, selection)).toStrictEqual(
    Result.ok({
      ...method,
      preprocessing: "最小最大変換",
      training: "近傍の投票",
      metric: "F1",
    }),
  );
});

test("ロジスティック回帰では勾配降下法を学習条件に残す", () => {
  expect(LearningMethod.toTrainingPlan(Logistic, Table, Binary)).toEqual(
    Result.ok({ ...Logistic, ...Binary }),
  );
});

test("画像分類で選んだAdamと対象クラスの再現率を使う", () => {
  const method = { task: "画像分類", model: "特徴抽出器＋分類層" } as const;
  const selection = {
    preprocessing: "拡縮・余白・正規化",
    training: "最終層だけを学習",
    loss: "交差エントロピー",
    optimizer: "Adam",
    metric: "対象クラスの再現率",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      {
        source: "画像",
        columns: {
          写真: { role: "画像パス", kind: "画像パス" },
          花: { role: "正解", kind: "多クラスラベル" },
        },
      },
      selection,
    ),
  ).toEqual(Result.ok({ ...method, ...selection }));
});

test.for([
  ["小型GPT", "訓練文書で語彙を作成", "ゼロから学習", "交差エントロピー"],
  [
    "基盤モデル＋LoRA",
    "基盤モデルの語彙を使用",
    "差分の追加学習",
    "回答と終了記号の交差エントロピー",
  ],
] as const)("%sの学習方法に合う語彙と損失を使う", ([
  model,
  preprocessing,
  training,
  loss,
]) => {
  const method = { task: "文章生成", model } as const;
  const selection = {
    preprocessing,
    training,
    loss,
    optimizer: "SGD",
    metric: "Perplexity",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      { source: "文章", columns: { 原稿: { role: "本文", kind: "文字列" } } },
      selection,
    ),
  ).toEqual(Result.ok({ ...method, ...selection }));
});

test.each([
  ["metric", "RMSE"],
  ["preprocessing", "基盤モデルの語彙を使用"],
  ["training", "近傍の投票"],
  ["loss", "平均二乗誤差"],
  ["optimizer", "Adam"],
  ["optimizer", "対象外"],
] as const)("二値分類の%sに候補外の%sを指定すると実行できない", (setting, value) => {
  const selection: TrainingSelection = { ...Binary, [setting]: value };
  expect(LearningMethod.toTrainingPlan(Logistic, Table, selection)).toEqual(
    Result.err({ status: "不適合", reason: "候補外", setting }),
  );
});

test("未検証の前処理では既知の手法でも実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(Logistic, Table, {
      ...Binary,
      preprocessing: "未検証",
    }),
  ).toEqual(
    Result.err({
      status: "未検証",
      reason: "未検証の設定",
      setting: "preprocessing",
    }),
  );
});

test("未検証の手法では実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      { ...Logistic, model: "未検証" },
      Table,
      Binary,
    ),
  ).toEqual(Result.err({ status: "未検証", reason: "未検証の手法" }));
});

test("分類に回帰専用の手法を使うと実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      { ...Logistic, model: "線形回帰" },
      Table,
      Binary,
    ),
  ).toEqual(Result.err({ status: "不適合", reason: "タスク違い" }));
});

test("入力形式に分類タスクがなければ実行できない", () => {
  expect(
    LearningMethod.toTrainingPlan(
      Logistic,
      { source: "音声", columns: {} },
      Binary,
    ),
  ).toEqual(Result.err({ status: "不適合", reason: "入力形式違い" }));
});

test("二値の正解列がない表では不足した役割が分かる", () => {
  expect(
    LearningMethod.toTrainingPlan(
      Logistic,
      { source: "表データ", columns: Features },
      Binary,
    ),
  ).toEqual(
    Result.err({
      status: "不適合",
      reason: "列の不備",
      gaps: [{ reason: "不足", role: "正解", expected: "二値ラベル" }],
    }),
  );
});

test("正解列のない表のk-meansではクラスタ内二乗和を残し以前の最適化だけを除く", () => {
  const method = { task: "クラスタリング", model: "k-means" } as const;
  const settings = {
    preprocessing: "標準化",
    training: "中心の反復更新",
    loss: "クラスタ内二乗和",
    metric: "シルエット係数",
  } as const;
  expect(
    LearningMethod.toTrainingPlan(
      method,
      { source: "表データ", columns: Features },
      { ...settings, optimizer: "勾配降下法" },
    ),
  ).toStrictEqual(Result.ok({ ...method, ...settings }));
});
