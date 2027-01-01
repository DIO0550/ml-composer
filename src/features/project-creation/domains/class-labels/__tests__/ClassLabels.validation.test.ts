import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { ClassLabels } from "../index";

test("3つ目以降も各ラベルの前後の空白を除き、順序を保つ", () => {
  expect(ClassLabels.create([" 赤 ", "緑　", "　青 "])).toEqual(
    Result.ok({ labels: ["赤", "緑", "青"] }),
  );
});

test.each([
  ["空欄", "　 "],
  ["重複", "　赤"],
])("前後の空白を除くと%sになる分類ラベルは使えない", (_, label) => {
  expect(ClassLabels.create(["赤 ", "緑", label])).toEqual(
    Result.err({ status: "incompatible", reason: "invalidClassLabels" }),
  );
});

test.each([
  ["青", true],
  ["黄", false],
] as const)("分類候補に「%s」が含まれるかは%s", (label, expected) => {
  const classes = Result.unwrap(ClassLabels.create(["赤", "緑", "青"]));
  expect(ClassLabels.contains(classes, label)).toBe(expected);
});
