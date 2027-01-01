import { expect, test } from "vitest";
import { LearningMethod } from "../index";

const Scaling = ["標準化", "最小最大変換", "なし"];
const Classification = ["正解率", "F1"];
const Neural = ["SGD", "Adam"];
const Image = ["マクロF1", "対象クラスの再現率", "正解率"];
const Generation = ["検証損失", "Perplexity"];
const Forecast = ["MAE", "RMSE"];
const Descent = ["勾配降下法"];

function choice(values: readonly string[]) {
  if (values.length === 1) {
    return { status: "固定", reason: "単一候補", values };
  }
  return { status: "変更可能", reason: "複数候補", values };
}

test.for([
  ["2クラス分類", "k近傍法", Scaling, "近傍の投票", [], [], Classification],
  [
    "2クラス分類",
    "決定木",
    Scaling,
    "木の分割",
    ["ジニ不純度"],
    [],
    Classification,
  ],
  [
    "2クラス分類",
    "ロジスティック回帰",
    Scaling,
    "係数を学習",
    ["二値交差エントロピー"],
    Descent,
    Classification,
  ],
  [
    "回帰",
    "線形回帰",
    Scaling,
    "係数を学習",
    ["平均二乗誤差"],
    Descent,
    ["RMSE"],
  ],
  [
    "クラスタリング",
    "k-means",
    Scaling,
    "中心の反復更新",
    ["クラスタ内二乗和"],
    [],
    ["シルエット係数"],
  ],
  [
    "画像分類",
    "特徴抽出器＋分類層",
    ["拡縮・余白・正規化"],
    "最終層だけを学習",
    ["交差エントロピー"],
    Neural,
    Image,
  ],
  [
    "画像分類",
    "小型CNN",
    ["拡縮・余白・正規化"],
    "ゼロから学習",
    ["交差エントロピー"],
    Neural,
    Image,
  ],
  [
    "文章分類",
    "多クラスロジスティック回帰",
    ["文字2-gram・TF-IDF", "文字3-gram・TF-IDF"],
    "係数を学習",
    ["交差エントロピー"],
    Descent,
    ["マクロF1", "正解率"],
  ],
  [
    "時系列予測",
    "リッジ回帰",
    ["過去の値・標準化"],
    "係数を学習",
    ["二乗誤差＋L2正則化"],
    [],
    Forecast,
  ],
  ["時系列予測", "直近値", ["直近の観測値"], "基準予測", [], [], Forecast],
  [
    "文字起こし",
    "Whisper",
    ["16 kHz・モノラル"],
    "追加学習",
    ["交差エントロピー"],
    Neural,
    ["文字誤り率（CER）"],
  ],
  [
    "文章生成",
    "小型GPT",
    ["訓練文書で語彙を作成"],
    "ゼロから学習",
    ["交差エントロピー"],
    Neural,
    Generation,
  ],
  [
    "文章生成",
    "基盤モデル＋LoRA",
    ["基盤モデルの語彙を使用"],
    "差分の追加学習",
    ["回答と終了記号の交差エントロピー"],
    Neural,
    Generation,
  ],
] as const)("%sの%sでは設定ごとの候補と理由が分かる", ([
  task,
  model,
  preprocessing,
  training,
  loss,
  optimizer,
  metric,
]) => {
  expect(LearningMethod.collectOptions({ task, model })).toEqual({
    status: "適合",
    preprocessing: choice(preprocessing),
    training: choice([training]),
    loss: loss.length ? choice(loss) : { status: "対象外", reason: "損失なし" },
    optimizer: optimizer.length
      ? choice(optimizer)
      : { status: "対象外", reason: "勾配更新なし" },
    metric: choice(metric),
  });
});

test("回帰に分類用の近傍法を選ぶとタスク違いになる", () => {
  expect(
    LearningMethod.collectOptions({ task: "回帰", model: "k近傍法" }),
  ).toEqual({ status: "不適合", reason: "タスク違い" });
});

test("未知の手法は未検証として候補を出さない", () => {
  expect(
    LearningMethod.collectOptions({ task: "回帰", model: "未検証" }),
  ).toEqual({ status: "未検証", reason: "未検証の手法" });
});
