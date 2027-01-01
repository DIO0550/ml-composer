import { assert, expect, test } from "vitest";
import { Result } from "@/utils/result";
import { LearningDraft, LearningTemplates } from "../index";

test.each([
  "gpt",
  "lora",
] as const)("%sは検証損失を主指標にしてSGDで学習を始める", (template) => {
  expect(LearningDraft.fromTemplate(template).selection).toMatchObject({
    metric: "validationLoss",
    optimizer: "sgd",
  });
});

test.each([
  "inquiry",
  "seasoningOcr",
] as const)("%sは文字2-gram・TF-IDFを使いマクロF1で評価を始める", (template) => {
  expect(LearningDraft.fromTemplate(template).selection).toMatchObject({
    preprocessing: "bigramTfIdf",
    metric: "macroF1",
  });
});

test("k近傍法の実行設定には前後の空白を除いた二値ラベルが入る", () => {
  const draft = LearningDraft.fromTemplate("neighbors");
  assert(draft.model === "neighbors");
  const settings = LearningDraft.toExecutionSettings({
    ...draft,
    labels: [" 北", "南　"],
  });
  expect(Result.unwrap(settings).labels).toStrictEqual(["北", "南"]);
});

test("文章分類の実行設定には前後の空白を除いた分類ラベルが入る", () => {
  const draft = LearningDraft.fromTemplate("inquiry");
  assert(draft.task === "textClassification");
  const settings = LearningDraft.toExecutionSettings({
    ...draft,
    labels: ["　交換", " 修理 ", "見積　"],
  });
  expect(Result.unwrap(settings).labels).toStrictEqual([
    "交換",
    "修理",
    "見積",
  ]);
});

test.each(
  Object.values(LearningTemplates),
)("%sを再適用しても下書き、入力、各列と学習設定を共有しない", (template) => {
  const first = LearningDraft.fromTemplate(template);
  const second = LearningDraft.fromTemplate(template);
  const firstColumns = new Set(Object.values(first.input.columns));
  expect(second).not.toBe(first);
  expect(second.input).not.toBe(first.input);
  expect(second.input.columns).not.toBe(first.input.columns);
  expect(
    Object.values(second.input.columns).some((column) =>
      firstColumns.has(column),
    ),
  ).toBe(false);
  expect(second.selection).not.toBe(first.selection);
});

test.each([
  "inspection",
  "inquiry",
  "seasoningOcr",
  "neighbors",
] as const)("%sを再適用しても分類ラベルの配列を共有しない", (template) => {
  const first = LearningDraft.fromTemplate(template);
  const second = LearningDraft.fromTemplate(template);
  expect(second.labels).not.toBe(first.labels);
});
