import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { LearningInput } from "../../learning-input";
import { DataSplit } from "../index";

const Body = { 原稿: { role: "body", kind: "text" } } as const;
const WithoutGroup = LearningInput.create("text", Body);
const WithGroup = LearningInput.create("text", {
  ...Body,
  著者: { role: "group", kind: "text" },
});

test.each([
  ["groupWithDuplicates", WithGroup],
  ["duplicates", WithoutGroup],
] as const)("グループ列の有無が合えば「%s」で分割できる", (split, input) => {
  expect(DataSplit.create(split, input)).toEqual(Result.ok(split));
});

test.each([
  ["groupWithDuplicates", WithoutGroup],
  ["duplicates", WithGroup],
] as const)("グループ列の有無が合わなければ「%s」で分割できない", (split, input) => {
  expect(DataSplit.create(split, input)).toEqual(
    Result.err({ status: "incompatible", reason: "groupSplitMismatch" }),
  );
});

test("グループ列があっても文書単位で分割できる", () => {
  expect(DataSplit.create("document", WithGroup)).toEqual(
    Result.ok("document"),
  );
});
