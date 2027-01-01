import { assert, expect, test } from "vitest";
import { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import {
  LearningDraft,
  type LearningTemplate,
  LearningTemplates,
} from "../index";

const Speech = {
  input: {
    source: "audio",
    columns: {
      file: { role: "recording" },
      text: { role: "transcript" },
      speaker_id: { role: "speakerId" },
    },
  },
  selection: { metric: "characterErrorRate", optimizer: "sgd" },
} as const;

const Examples = {
  inspection: {
    input: {
      columns: { path: { role: "imagePath" }, part_id: { role: "group" } },
    },
    labels: ["正常", "傷あり"],
    targetLabel: Option.some("傷あり"),
    selection: { metric: "targetRecall", optimizer: "adam" },
  },
  inquiry: {
    input: { columns: { thread_id: { role: "group" } } },
    labels: ["配送", "請求", "返品"],
  },
  sales: {
    input: {
      columns: {
        date: { role: "timestamp" },
        units: { role: "forecastTarget" },
        series_id: { role: "seriesId" },
      },
    },
    interval: "day",
    range: "nonnegative",
    selection: { metric: "mae" },
  },
  seasoningOcr: {
    input: {
      columns: { text: { role: "body" }, product_id: { role: "group" } },
    },
    labels: ["商品名", "メーカー名", "内容量", "宣伝文", "日付"],
    format: "coreMl",
  },
  meeting: Speech,
  neighbors: {
    input: {
      columns: {
        x1: { role: "feature" },
        x2: { role: "feature" },
        label: { role: "target" },
      },
    },
    labels: ["A", "B"],
    k: 5,
    selection: {
      preprocessing: "none",
      metric: "accuracy",
      loss: "inactive",
      optimizer: "inactive",
    },
  },
  transcription: Speech,
  gpt: {
    input: { columns: { "corpus.txt": { role: "body" } } },
    selection: {
      preprocessing: "buildVocabulary",
      training: "fromScratch",
    },
  },
  lora: {
    input: { columns: { "dialogue.jsonl": { role: "body" } } },
    selection: {
      preprocessing: "baseVocabulary",
      training: "fineTuneAdapters",
    },
  },
} as const satisfies Record<LearningTemplate, unknown>;

test.each(
  Object.values(LearningTemplates),
)("%sの初期値を下書きに展開する", (name) => {
  expect(LearningDraft.fromTemplate(name)).toMatchObject(Examples[name]);
});

test("同じテンプレートを再適用しても列とラベルを共有しない", () => {
  const first = LearningDraft.fromTemplate("inspection");
  const second = LearningDraft.fromTemplate("inspection");
  expect(first.input.columns).not.toBe(second.input.columns);
  expect(first.input.columns.label).not.toBe(second.input.columns.label);
  expect(first.labels).not.toBe(second.labels);
  expect(first.selection).not.toBe(second.selection);
});

test("花3種への編集後に部品検査を再適用すると原本のラベルに戻る", () => {
  const draft = LearningDraft.fromTemplate("inspection");
  assert(draft.model === "extractor");
  const flowers = {
    ...draft,
    input: {
      ...draft.input,
      columns: {
        ...draft.input.columns,
        label: { role: "target", kind: "multiclassLabel" },
      },
    },
    labels: ["バラ", "ユリ", "キク"],
    targetLabel: Option.some("バラ"),
  } as const satisfies LearningDraft;
  const restored = LearningDraft.fromTemplate("inspection");
  expect(restored.labels).toEqual(["正常", "傷あり"]);
  expect(
    Result.unwrap(LearningDraft.toExecutionSettings(flowers)).labels,
  ).toEqual(["バラ", "ユリ", "キク"]);
});
