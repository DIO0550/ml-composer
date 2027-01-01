import { expect, test } from "vitest";
import { ColumnAssignment } from "../index";

const FeatureRequirement = {
  role: "feature",
  expected: "numeric",
  count: "oneOrMore",
} as const;
const LabelRequirement = {
  role: "target",
  expected: "label",
  count: "one",
} as const;
const GroupRequirement = {
  role: "group",
  expected: "id",
  count: "optional",
} as const;
const NumericFeature = { role: "feature", kind: "numeric" } as const;

test("列識別子ごとに役割と型だけを引き継ぐ", () => {
  const columns = {
    高さ: { ...NumericFeature, unit: "cm" },
    色: { role: "target", kind: "multiclassLabel", samples: ["赤", "青"] },
  } as const;
  expect(ColumnAssignment.create(columns)).toStrictEqual({
    高さ: NumericFeature,
    色: { role: "target", kind: "multiclassLabel" },
  });
});

test("割り当てがないときは必須の役割だけが不足する", () => {
  expect(
    ColumnAssignment.collectGaps(
      [],
      [LabelRequirement, GroupRequirement, FeatureRequirement],
    ),
  ).toEqual([
    { reason: "missing", role: "target", expected: "label" },
    { reason: "missing", role: "feature", expected: "numeric" },
  ]);
});

test.each([
  "numeric",
  "text",
] as const)("グループのIDには%sを使える", (kind) => {
  expect(
    ColumnAssignment.collectGaps([{ role: "group", kind }], [GroupRequirement]),
  ).toEqual([]);
});

test.each([
  "binaryLabel",
  "multiclassLabel",
] as const)("正解ラベルには%sを使える", (kind) => {
  expect(
    ColumnAssignment.collectGaps(
      [{ role: "target", kind }],
      [LabelRequirement],
    ),
  ).toEqual([]);
});

test("列の並びにかかわらず型違いを要求順に示す", () => {
  const columns = [
    { role: "group", kind: "timestamp" },
    { role: "target", kind: "numeric" },
  ] as const;
  expect(
    ColumnAssignment.collectGaps(columns, [LabelRequirement, GroupRequirement]),
  ).toEqual([
    { reason: "typeMismatch", role: "target", expected: "label" },
    { reason: "typeMismatch", role: "group", expected: "id" },
  ]);
});

test("必須の1列も任意の列も2列あれば複数指定になる", () => {
  const columns = [
    { role: "target", kind: "binaryLabel" },
    { role: "target", kind: "multiclassLabel" },
    { role: "group", kind: "text" },
    { role: "group", kind: "numeric" },
  ] as const;
  expect(
    ColumnAssignment.collectGaps(columns, [LabelRequirement, GroupRequirement]),
  ).toEqual([
    { reason: "multiple", role: "target" },
    { reason: "multiple", role: "group" },
  ]);
});

test("数値の特徴量は複数列を割り当てられる", () => {
  expect(
    ColumnAssignment.collectGaps(
      [NumericFeature, NumericFeature],
      [FeatureRequirement],
    ),
  ).toEqual([]);
});

test("数値の特徴量に文字列が混ざると型違いになる", () => {
  const columns = [NumericFeature, { role: "feature", kind: "text" }] as const;
  expect(ColumnAssignment.collectGaps(columns, [FeatureRequirement])).toEqual([
    { reason: "typeMismatch", role: "feature", expected: "numeric" },
  ]);
});
