import { expect, test } from "vitest";
import { LearningTemplate } from "../index";

test.each([
  [
    "inspection",
    "imageClassification",
    { source: "image", columns: { label: { kind: "binaryLabel" } } },
  ],
  [
    "inquiry",
    "textClassification",
    { source: "text", columns: { thread_id: { kind: "text" } } },
  ],
  [
    "sales",
    "forecasting",
    { source: "timeSeries", columns: { units: { kind: "numeric" } } },
  ],
  [
    "seasoningOcr",
    "textClassification",
    { source: "text", columns: { product_id: { kind: "text" } } },
  ],
  [
    "meeting",
    "transcription",
    { source: "audio", columns: { file: { kind: "recording" } } },
  ],
  [
    "neighbors",
    "binaryClassification",
    { source: "tabular", columns: { label: { kind: "binaryLabel" } } },
  ],
  [
    "transcription",
    "transcription",
    { source: "audio", columns: { speaker_id: { kind: "text" } } },
  ],
  [
    "gpt",
    "textGeneration",
    { source: "text", columns: { "corpus.txt": { kind: "text" } } },
  ],
  [
    "lora",
    "textGeneration",
    { source: "text", columns: { "dialogue.jsonl": { kind: "text" } } },
  ],
] as const)("%sは%sに対応する入力形式と列型で始める", (template, task, input) => {
  expect(LearningTemplate.toInitialValues(template)).toMatchObject({
    task,
    input,
  });
});
