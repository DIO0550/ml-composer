import { expectTypeOf, test } from "vitest";
import type { LearningInput, TaskCandidate, TaskGap } from "../index";

test("入力種類とタスクと役割と列型と理由の語彙は仕様の範囲に限られる", () => {
  type Column = LearningInput["columns"][string];

  expectTypeOf<LearningInput["source"]>().toEqualTypeOf<
    "tabular" | "image" | "text" | "timeSeries" | "audio"
  >();
  expectTypeOf<TaskCandidate["task"]>().toEqualTypeOf<
    | "binaryClassification"
    | "regression"
    | "clustering"
    | "imageClassification"
    | "textClassification"
    | "textGeneration"
    | "forecasting"
    | "transcription"
  >();
  expectTypeOf<Column["role"]>().toEqualTypeOf<
    | "unassigned"
    | "identifier"
    | "feature"
    | "target"
    | "body"
    | "imagePath"
    | "group"
    | "timestamp"
    | "forecastTarget"
    | "seriesId"
    | "recording"
    | "transcript"
    | "speakerId"
  >();
  expectTypeOf<Column["kind"]>().toEqualTypeOf<
    | "numeric"
    | "binaryLabel"
    | "multiclassLabel"
    | "text"
    | "timestamp"
    | "imagePath"
    | "recording"
  >();
  expectTypeOf<TaskGap["reason"]>().toEqualTypeOf<
    "missing" | "typeMismatch" | "multiple"
  >();
  expectTypeOf<LearningInput["columns"]>().toEqualTypeOf<
    Readonly<Record<string, Readonly<Column>>>
  >();
  expectTypeOf<typeof LearningInput.collectCandidates>().returns.toEqualTypeOf<
    readonly TaskCandidate[]
  >();
  expectTypeOf<TaskCandidate["gaps"]>().toEqualTypeOf<readonly TaskGap[]>();
});
