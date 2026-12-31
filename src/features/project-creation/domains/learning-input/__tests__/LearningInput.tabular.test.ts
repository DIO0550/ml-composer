import { expect, test } from "vitest";
import { LearningInput } from "../index";

const Measurements = {
  気温: { role: "特徴量", kind: "数値" },
  湿度: { role: "特徴量", kind: "数値" },
} as const;
const Rain = { role: "正解", kind: "二値ラベル" } as const;
const Amount = { role: "正解", kind: "数値" } as const;
const Clustering = { task: "クラスタリング", gaps: [] } as const;

function tabular(columns: LearningInput["columns"]) {
  return LearningInput.collectCandidates({ source: "表データ", columns });
}

test("数値特徴量だけの表ではクラスタリングだけを選べる", () => {
  expect(tabular(Measurements)).toEqual([
    {
      task: "2クラス分類",
      gaps: [{ reason: "不足", role: "正解", expected: "二値ラベル" }],
    },
    {
      task: "回帰",
      gaps: [{ reason: "不足", role: "正解", expected: "数値" }],
    },
    Clustering,
  ]);
});

test("二値の正解を割り当てると分類を選べて回帰は型が合わない", () => {
  expect(tabular({ ...Measurements, 降雨: Rain })).toEqual([
    { task: "2クラス分類", gaps: [] },
    {
      task: "回帰",
      gaps: [{ reason: "型違い", role: "正解", expected: "数値" }],
    },
    Clustering,
  ]);
});

test("数値の目的変数を割り当てると回帰を選べて分類は型が合わない", () => {
  expect(tabular({ ...Measurements, 雨量: Amount })).toEqual([
    {
      task: "2クラス分類",
      gaps: [{ reason: "型違い", role: "正解", expected: "二値ラベル" }],
    },
    { task: "回帰", gaps: [] },
    Clustering,
  ]);
});

test("多クラスの正解では表の二値分類を選べない", () => {
  const candidates = tabular({
    ...Measurements,
    天候: { role: "正解", kind: "多クラスラベル" },
  });
  expect(candidates.filter(({ task }) => task === "2クラス分類")).toEqual([
    {
      task: "2クラス分類",
      gaps: [{ reason: "型違い", role: "正解", expected: "二値ラベル" }],
    },
  ]);
});

test("数値の正解と識別子だけではクラスタリングの特徴量が足りない", () => {
  const candidates = tabular({
    雨量: Amount,
    観測所: { role: "識別子", kind: "数値" },
    日照: { role: "未割当", kind: "数値" },
  });
  expect(candidates.filter(({ task }) => task === "クラスタリング")).toEqual([
    {
      task: "クラスタリング",
      gaps: [{ reason: "不足", role: "特徴量", expected: "数値" }],
    },
  ]);
});

test("数値特徴量があっても文字列を特徴量に含めると型が合わない", () => {
  const candidates = tabular({
    ...Measurements,
    地域: { role: "特徴量", kind: "文字列" },
    降雨: Rain,
  });
  const mismatch = { reason: "型違い", role: "特徴量", expected: "数値" };
  expect(
    candidates.map(({ gaps }) => gaps.filter(({ role }) => role === "特徴量")),
  ).toEqual([[mismatch], [mismatch], [mismatch]]);
});

test("正解を複数割り当てると教師ありの候補だけに重複が出る", () => {
  const duplicate = { reason: "複数指定", role: "正解" };
  expect(tabular({ ...Measurements, 降雨: Rain, 雨量: Amount })).toEqual([
    { task: "2クラス分類", gaps: [duplicate] },
    { task: "回帰", gaps: [duplicate] },
    Clustering,
  ]);
});

test("数値特徴量が1列だけでもクラスタリングを選べる", () => {
  expect(tabular({ 気温: Measurements.気温 })).toContainEqual(Clustering);
});
