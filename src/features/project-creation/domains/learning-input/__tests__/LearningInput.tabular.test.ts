import { expect, test } from "vitest";
import { LearningInput } from "../index";

const Measurements = {
  気温: { role: "feature", kind: "numeric" },
  湿度: { role: "feature", kind: "numeric" },
} as const;
const Rain = { role: "target", kind: "binaryLabel" } as const;
const Amount = { role: "target", kind: "numeric" } as const;
const Clustering = { task: "clustering", gaps: [] } as const;

function tabular(columns: LearningInput["columns"]) {
  return LearningInput.collectCandidates({ source: "tabular", columns });
}

test("数値特徴量だけの表ではクラスタリングだけを選べる", () => {
  expect(tabular(Measurements)).toEqual([
    {
      task: "binaryClassification",
      gaps: [{ reason: "missing", role: "target", expected: "binaryLabel" }],
    },
    {
      task: "regression",
      gaps: [{ reason: "missing", role: "target", expected: "numeric" }],
    },
    Clustering,
  ]);
});

test("二値の正解を割り当てると分類を選べて回帰は型が合わない", () => {
  expect(tabular({ ...Measurements, 降雨: Rain })).toEqual([
    { task: "binaryClassification", gaps: [] },
    {
      task: "regression",
      gaps: [{ reason: "typeMismatch", role: "target", expected: "numeric" }],
    },
    Clustering,
  ]);
});

test("数値の目的変数を割り当てると回帰を選べて分類は型が合わない", () => {
  expect(tabular({ ...Measurements, 雨量: Amount })).toEqual([
    {
      task: "binaryClassification",
      gaps: [
        { reason: "typeMismatch", role: "target", expected: "binaryLabel" },
      ],
    },
    { task: "regression", gaps: [] },
    Clustering,
  ]);
});

test("多クラスの正解では表の二値分類を選べない", () => {
  const candidates = tabular({
    ...Measurements,
    天候: { role: "target", kind: "multiclassLabel" },
  });
  expect(
    candidates.filter(({ task }) => task === "binaryClassification"),
  ).toEqual([
    {
      task: "binaryClassification",
      gaps: [
        { reason: "typeMismatch", role: "target", expected: "binaryLabel" },
      ],
    },
  ]);
});

test("数値の正解と識別子だけではクラスタリングの特徴量が足りない", () => {
  const candidates = tabular({
    雨量: Amount,
    観測所: { role: "identifier", kind: "numeric" },
    日照: { role: "unassigned", kind: "numeric" },
  });
  expect(candidates.filter(({ task }) => task === "clustering")).toEqual([
    {
      task: "clustering",
      gaps: [{ reason: "missing", role: "feature", expected: "numeric" }],
    },
  ]);
});

test("数値特徴量があっても文字列を特徴量に含めると型が合わない", () => {
  const candidates = tabular({
    ...Measurements,
    地域: { role: "feature", kind: "text" },
    降雨: Rain,
  });
  const mismatch = {
    reason: "typeMismatch",
    role: "feature",
    expected: "numeric",
  };
  expect(
    candidates.map(({ gaps }) => gaps.filter(({ role }) => role === "feature")),
  ).toEqual([[mismatch], [mismatch], [mismatch]]);
});

test("正解を複数割り当てると教師ありの候補だけに重複が出る", () => {
  const duplicate = { reason: "multiple", role: "target" };
  expect(tabular({ ...Measurements, 降雨: Rain, 雨量: Amount })).toEqual([
    { task: "binaryClassification", gaps: [duplicate] },
    { task: "regression", gaps: [duplicate] },
    Clustering,
  ]);
});

test("数値特徴量が1列だけでもクラスタリングを選べる", () => {
  expect(tabular({ 気温: Measurements.気温 })).toContainEqual(Clustering);
});
