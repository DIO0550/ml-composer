import { expect, test } from "vitest";
import { LearningMethod } from "../index";

const Scaling = ["standardize", "minMax", "none"];
const Classification = ["accuracy", "f1"];
const Neural = ["sgd", "adam"];
const Image = ["macroF1", "targetRecall", "accuracy"];
const Generation = ["validationLoss", "perplexity"];
const Forecast = ["mae", "rmse"];
const Descent = ["gradientDescent"];

function choice(values: readonly string[]) {
  if (values.length === 1) {
    return { status: "fixed", reason: "singleChoice", values };
  }
  return { status: "editable", reason: "multipleChoices", values };
}

test.for([
  [
    "binaryClassification",
    "neighbors",
    Scaling,
    "neighborVote",
    [],
    [],
    Classification,
  ],
  [
    "binaryClassification",
    "tree",
    Scaling,
    "treeSplit",
    ["gini"],
    [],
    Classification,
  ],
  [
    "binaryClassification",
    "logistic",
    Scaling,
    "fitCoefficients",
    ["binaryCrossEntropy"],
    Descent,
    Classification,
  ],
  [
    "regression",
    "linear",
    Scaling,
    "fitCoefficients",
    ["meanSquaredError"],
    Descent,
    ["rmse"],
  ],
  [
    "clustering",
    "kMeans",
    Scaling,
    "updateCenters",
    ["withinClusterSse"],
    [],
    ["silhouette"],
  ],
  [
    "imageClassification",
    "extractor",
    ["resizePadNormalize"],
    "lastLayer",
    ["crossEntropy"],
    Neural,
    Image,
  ],
  [
    "imageClassification",
    "cnn",
    ["resizePadNormalize"],
    "fromScratch",
    ["crossEntropy"],
    Neural,
    Image,
  ],
  [
    "textClassification",
    "multiclass",
    ["bigramTfIdf", "trigramTfIdf"],
    "fitCoefficients",
    ["crossEntropy"],
    Descent,
    ["macroF1", "accuracy"],
  ],
  [
    "forecasting",
    "ridge",
    ["standardizeLags"],
    "fitCoefficients",
    ["l2SquaredError"],
    [],
    Forecast,
  ],
  [
    "forecasting",
    "lastValue",
    ["lastObservation"],
    "baseline",
    [],
    [],
    Forecast,
  ],
  [
    "transcription",
    "whisper",
    ["mono16Khz"],
    "fineTuning",
    ["crossEntropy"],
    Neural,
    ["characterErrorRate"],
  ],
  [
    "textGeneration",
    "gpt",
    ["buildVocabulary"],
    "fromScratch",
    ["crossEntropy"],
    Neural,
    Generation,
  ],
  [
    "textGeneration",
    "lora",
    ["baseVocabulary"],
    "fineTuneAdapters",
    ["responseCrossEntropy"],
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
    status: "compatible",
    preprocessing: choice(preprocessing),
    training: choice([training]),
    loss: loss.length ? choice(loss) : { status: "inactive", reason: "noLoss" },
    optimizer: optimizer.length
      ? choice(optimizer)
      : { status: "inactive", reason: "noGradient" },
    metric: choice(metric),
  });
});

test("回帰に分類用の近傍法を選ぶとタスク違いになる", () => {
  expect(
    LearningMethod.collectOptions({ task: "regression", model: "neighbors" }),
  ).toEqual({ status: "incompatible", reason: "taskMismatch" });
});

test("未知の手法は未検証として候補を出さない", () => {
  expect(
    LearningMethod.collectOptions({ task: "regression", model: "unverified" }),
  ).toEqual({ status: "unverified", reason: "unverifiedMethod" });
});
