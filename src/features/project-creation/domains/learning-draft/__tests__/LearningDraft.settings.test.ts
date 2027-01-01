import { expect, test } from "vitest";
import { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import {
  LearningDraft,
  type LearningTemplate,
  LearningTemplates,
} from "../index";

const Audio = { model: "whisper", split: "speaker", format: "native" };
const Text = { model: "multiclass", split: "groupWithDuplicates" };
const Generation = {
  split: "document",
  format: "native",
  metric: "validationLoss",
};
const Expected = {
  inspection: {
    model: "extractor",
    split: "groupWithDuplicates",
    targetLabel: Option.some("傷あり"),
    format: "native",
  },
  inquiry: { ...Text, format: "native" },
  sales: {
    model: "ridge",
    split: "chronological",
    interval: "day",
    range: "nonnegative",
    format: "native",
  },
  seasoningOcr: { ...Text, format: "coreMl" },
  meeting: Audio,
  neighbors: {
    model: "neighbors",
    split: "fixedSample",
    k: 5,
    format: "reuse",
  },
  transcription: Audio,
  gpt: { ...Generation, model: "gpt" },
  lora: { ...Generation, model: "lora" },
} as const satisfies Record<LearningTemplate, unknown>;

function fromTemplate(template: LearningTemplate) {
  return LearningDraft.toExecutionSettings(
    LearningDraft.fromTemplate(template),
  );
}

test("組込み9例は対応する実行設定に展開できる", () => {
  const templates = Object.values(LearningTemplates);
  expect(
    templates.map((name) => Result.unwrap(fromTemplate(name))),
  ).toMatchObject(templates.map((name) => Expected[name]));
});

const Inquiry = {
  input: {
    source: "text",
    columns: {
      text: { role: "body", kind: "text" },
      label: { role: "target", kind: "multiclassLabel" },
      thread_id: { role: "group", kind: "text" },
    },
  },
  task: "textClassification",
  model: "multiclass",
  labels: ["配送", "請求", "返品"],
  split: "groupWithDuplicates",
  format: "native",
} as const;
const Selection = {
  preprocessing: "bigramTfIdf",
  training: "fitCoefficients",
  metric: "macroF1",
  loss: "crossEntropy",
  optimizer: "gradientDescent",
} as const;
const Manual = {
  ...Inquiry,
  selection: Selection,
} as const satisfies LearningDraft;

test("手入力の問い合わせと展開結果は同じ実行設定になる", () => {
  const expected = Result.ok({ ...Inquiry, ...Selection });
  expect(LearningDraft.toExecutionSettings(Manual)).toStrictEqual(expected);
  expect(fromTemplate("inquiry")).toStrictEqual(expected);
});

test("分類にRMSEを指定すると手入力・展開とも不適合になる", () => {
  const error = Result.err({
    status: "incompatible",
    reason: "unsupportedChoice",
    setting: "metric",
  });
  const selection = { ...Selection, metric: "rmse" } as const;
  const preset = LearningDraft.fromTemplate("inquiry");
  expect(LearningDraft.toExecutionSettings({ ...Manual, selection })).toEqual(
    error,
  );
  expect(LearningDraft.toExecutionSettings({ ...preset, selection })).toEqual(
    error,
  );
});

test("会議録と文字起こしは同一の音声設定になる", () => {
  expect(Result.unwrap(fromTemplate("meeting"))).toStrictEqual(
    Result.unwrap(fromTemplate("transcription")),
  );
});

test("利用者データ・権限・由来を実行設定に含めない", () => {
  const { input } = Manual;
  const previous = {
    ...Manual,
    template: "inquiry",
    permissions: ["read"],
    input: {
      ...input,
      rows: ["私用"],
      columns: {
        ...input.columns,
        text: { ...input.columns.text, sample: "本文サンプル" },
      },
    },
  };
  expect(LearningDraft.toExecutionSettings(previous)).toStrictEqual(
    LearningDraft.toExecutionSettings(Manual),
  );
});
