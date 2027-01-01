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

test("対象ラベルに付随する権限とサンプルは実行設定に含めない", () => {
  const draft = LearningDraft.fromTemplate("inspection");
  const targetLabel = {
    ...Option.some("傷あり"),
    permissions: ["read"],
    sample: "検査画像",
  };
  const previous = Object.assign({}, draft, { targetLabel });
  expect(
    Result.unwrap(LearningDraft.toExecutionSettings(previous)).targetLabel,
  ).toStrictEqual(Option.some("傷あり"));
});

test("近傍数を変更しても二値ラベルを保ち、損失と最適化を渡さない", () => {
  const draft = LearningDraft.fromTemplate("neighbors");
  const edited = Object.assign({}, draft, { k: 7 });
  const settings = Result.unwrap(LearningDraft.toExecutionSettings(edited));
  expect(settings).toMatchObject({ k: 7, labels: ["A", "B"] });
  expect(settings).not.toHaveProperty("loss");
  expect(settings).not.toHaveProperty("optimizer");
});

test("販売予測を時間単位で負値も扱う設定に変更できる", () => {
  const draft = LearningDraft.fromTemplate("sales");
  const conditions = { interval: "hour", range: "signed" } as const;
  const edited = Object.assign({}, draft, conditions);
  expect(
    Result.unwrap(LearningDraft.toExecutionSettings(edited)),
  ).toMatchObject(conditions);
});

test("部品検査の正解列は二値ラベルで始まる", () => {
  const { input } = LearningDraft.fromTemplate("inspection");
  expect(input.columns.label).toEqual({ role: "target", kind: "binaryLabel" });
});

test("部品検査を花3種の分類に変更すると新しい対象ラベルで評価する", () => {
  const draft = LearningDraft.fromTemplate("inspection");
  const { columns } = draft.input;
  const edited = Object.assign({}, draft, {
    input: {
      ...draft.input,
      columns: {
        ...columns,
        label: { ...columns.label, kind: "multiclassLabel" },
      },
    },
    labels: ["バラ", "ユリ", "キク"],
    targetLabel: Option.some("バラ"),
  } as const);
  expect(
    Result.unwrap(LearningDraft.toExecutionSettings(edited)).targetLabel,
  ).toStrictEqual(Option.some("バラ"));
});

test("問い合わせの正解列がなければ不足する役割と型を返す", () => {
  const { text, thread_id } = Manual.input.columns;
  const input = { ...Manual.input, columns: { text, thread_id } };
  expect(LearningDraft.toExecutionSettings({ ...Manual, input })).toEqual(
    Result.err({
      status: "incompatible",
      reason: "invalidColumns",
      gaps: [{ reason: "missing", role: "target", expected: "label" }],
    }),
  );
});

test.each([
  "inspection",
  "inquiry",
] as const)("%sはグループ列の有無と分割方針が一致する場合だけ実行できる", (template) => {
  const draft = LearningDraft.fromTemplate(template);
  const columns = Object.fromEntries(
    Object.entries(draft.input.columns).filter(
      ([, column]) => column.role !== "group",
    ),
  );
  const ungrouped = { ...draft, input: { ...draft.input, columns } };
  const duplicateOnly = { split: "duplicates" } as const;
  const error = Result.err({
    status: "incompatible",
    reason: "groupSplitMismatch",
  });
  expect(Result.unwrap(LearningDraft.toExecutionSettings(draft)).split).toBe(
    "groupWithDuplicates",
  );
  expect(
    LearningDraft.toExecutionSettings(Object.assign({}, draft, duplicateOnly)),
  ).toEqual(error);
  expect(LearningDraft.toExecutionSettings(ungrouped)).toEqual(error);
  expect(
    Result.unwrap(
      LearningDraft.toExecutionSettings(
        Object.assign({}, ungrouped, duplicateOnly),
      ),
    ).split,
  ).toBe("duplicates");
});

test.each([
  Option.none,
  Option.some("未知"),
])("対象クラスの再現率では未指定か候補外のラベルを拒否する（%j）", (targetLabel) => {
  const draft = LearningDraft.fromTemplate("inspection");
  const edited = Object.assign({}, draft, { targetLabel });
  expect(LearningDraft.toExecutionSettings(edited)).toEqual(
    Result.err({ status: "incompatible", reason: "invalidTargetLabel" }),
  );
});

test("画像分類でマクロF1を使う場合は対象ラベルを省略できる", () => {
  const draft = LearningDraft.fromTemplate("inspection");
  const edited = Object.assign({}, draft, {
    targetLabel: Option.none,
    selection: { ...draft.selection, metric: "macroF1" } as const,
  });
  expect(Result.unwrap(LearningDraft.toExecutionSettings(edited)).metric).toBe(
    "macroF1",
  );
});

test.each([
  0,
  -1,
  2,
  1.5,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.MAX_SAFE_INTEGER + 1,
])("正の奇数の安全な整数ではない近傍数 %s を拒否する", (k) => {
  const draft = LearningDraft.fromTemplate("neighbors");
  expect(
    LearningDraft.toExecutionSettings(Object.assign({}, draft, { k })),
  ).toEqual(
    Result.err({ status: "incompatible", reason: "invalidNeighborCount" }),
  );
});

test("近傍数の最小値1を受け入れる", () => {
  const draft = LearningDraft.fromTemplate("neighbors");
  const edited = Object.assign({}, draft, { k: 1 });
  expect(Result.unwrap(LearningDraft.toExecutionSettings(edited)).k).toBe(1);
});

test.each([
  { template: "neighbors", labels: ["", "A"] },
  { template: "neighbors", labels: ["A", "A"] },
  { template: "inspection", labels: ["　", "傷あり"] },
  { template: "inspection", labels: ["傷あり ", "傷あり"] },
] as const)("$template は前後の空白を除いたラベルが空欄または重複なら拒否する（$labels）", ({
  template,
  labels,
}) => {
  const draft = LearningDraft.fromTemplate(template);
  const edited = Object.assign({}, draft, { labels });
  expect(LearningDraft.toExecutionSettings(edited)).toEqual(
    Result.err({ status: "incompatible", reason: "invalidClassLabels" }),
  );
});

test.each([
  ["配送", "　", "返品"],
  ["配送", "請求", " 配送 "],
] as const)("自由構成の文章分類で空欄と重複を拒否する（%s、%s、%s）", (...labels) => {
  expect(LearningDraft.toExecutionSettings({ ...Manual, labels })).toEqual(
    Result.err({ status: "incompatible", reason: "invalidClassLabels" }),
  );
});

test("画像分類のラベルと再現率の対象は前後の空白を除いて照合する", () => {
  const draft = LearningDraft.fromTemplate("inspection");
  const edited = Object.assign({}, draft, {
    labels: [" 正常", "傷あり　"] as const,
    targetLabel: Option.some(" 傷あり "),
  });
  expect(LearningDraft.toExecutionSettings(edited)).toStrictEqual(
    LearningDraft.toExecutionSettings(draft),
  );
  expect(edited.labels).toEqual([" 正常", "傷あり　"]);
});

test.each([
  "macroF1",
  "accuracy",
] as const)("再現率から%sに切り替えると実行設定から対象ラベルを外す", (metric) => {
  const draft = LearningDraft.fromTemplate("inspection");
  const edited = { ...draft, selection: { ...draft.selection, metric } };
  expect(
    Result.unwrap(LearningDraft.toExecutionSettings(edited)).targetLabel,
  ).toStrictEqual(Option.none);
  expect(edited.targetLabel).toStrictEqual(Option.some("傷あり"));
});
