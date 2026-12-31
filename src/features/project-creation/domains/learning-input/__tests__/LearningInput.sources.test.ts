import { expect, test } from "vitest";
import { LearningInput } from "../index";

const Body = { 便り: { role: "本文", kind: "文字列" } } as const;
const Messages = {
  ...Body,
  分野: { role: "正解", kind: "多クラスラベル" },
} as const;
const Photos = {
  保管先: { role: "画像パス", kind: "画像パス" },
  合否: { role: "正解", kind: "二値ラベル" },
} as const;
const Readings = {
  受信時刻: { role: "日時", kind: "日時" },
  気圧: { role: "予測対象", kind: "数値" },
} as const;
const Speech = {
  音源: { role: "録音", kind: "録音" },
  書き起こし: { role: "正解文", kind: "文字列" },
} as const;
const Speaker = { 発言者: { role: "話者ID", kind: "文字列" } } as const;
const Group = { role: "グループ", kind: "数値" } as const;
const Series = { role: "系列ID", kind: "文字列" } as const;
const Generation = { task: "文章生成", gaps: [] } as const;
const TextTasks = [{ task: "文章分類", gaps: [] }, Generation] as const;
const ImageTasks = [{ task: "画像分類", gaps: [] }] as const;
const ForecastTasks = [{ task: "時系列予測", gaps: [] }] as const;
const MissingLabel = { reason: "不足", role: "正解", expected: "ラベル" };
const DuplicateGroup = { reason: "複数指定", role: "グループ" };

test("本文だけの文章では生成だけを選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "文章", columns: Body }),
  ).toEqual([{ task: "文章分類", gaps: [MissingLabel] }, Generation]);
});

test("任意の名前の本文と多クラスの正解で文章分類と生成を選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "文章", columns: Messages }),
  ).toEqual(TextTasks);
});

test("文章の本文と正解がないと分類の不足を両方示す", () => {
  const missingBody = { reason: "不足", role: "本文", expected: "文字列" };
  expect(
    LearningInput.collectCandidates({ source: "文章", columns: {} }),
  ).toEqual([
    { task: "文章分類", gaps: [missingBody, MissingLabel] },
    { task: "文章生成", gaps: [missingBody] },
  ]);
});

test("画像パスと二値の正解で画像分類だけを選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "画像", columns: Photos }),
  ).toEqual(ImageTasks);
});

test("画像パスが無く数値が正解なら両方の理由を示す", () => {
  const columns = { 重さ: { role: "正解", kind: "数値" } } as const;
  expect(LearningInput.collectCandidates({ source: "画像", columns })).toEqual([
    {
      task: "画像分類",
      gaps: [
        { reason: "不足", role: "画像パス", expected: "画像パス" },
        { reason: "型違い", role: "正解", expected: "ラベル" },
      ],
    },
  ]);
});

test("日時と数値の予測対象があれば系列IDなしで予測を選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "時系列", columns: Readings }),
  ).toEqual(ForecastTasks);
});

test("日時が無く予測対象が文章なら両方の理由を示す", () => {
  const columns = { 予報: { role: "予測対象", kind: "文字列" } } as const;
  expect(
    LearningInput.collectCandidates({ source: "時系列", columns }),
  ).toEqual([
    {
      task: "時系列予測",
      gaps: [
        { reason: "不足", role: "日時", expected: "日時" },
        { reason: "型違い", role: "予測対象", expected: "数値" },
      ],
    },
  ]);
});

test("録音と正解文だけでは話者IDが足りない", () => {
  expect(
    LearningInput.collectCandidates({ source: "音声", columns: Speech }),
  ).toEqual([
    {
      task: "文字起こし",
      gaps: [{ reason: "不足", role: "話者ID", expected: "ID" }],
    },
  ]);
});

test("録音と正解文と話者IDで文字起こしだけを選べる", () => {
  const columns = { ...Speech, ...Speaker };
  expect(LearningInput.collectCandidates({ source: "音声", columns })).toEqual([
    { task: "文字起こし", gaps: [] },
  ]);
});

test("グループ列が1列なら画像分類を選べる", () => {
  const columns = { ...Photos, 撮影者: Group };
  expect(LearningInput.collectCandidates({ source: "画像", columns })).toEqual(
    ImageTasks,
  );
});

test("グループ列が2列なら画像分類に複数指定を示す", () => {
  const columns = { ...Photos, 撮影者: Group, 被写体: Group };
  expect(LearningInput.collectCandidates({ source: "画像", columns })).toEqual([
    { task: "画像分類", gaps: [DuplicateGroup] },
  ]);
});

test("グループ列が1列なら文章分類と生成を選べる", () => {
  const columns = { ...Messages, 著者: Group };
  expect(LearningInput.collectCandidates({ source: "文章", columns })).toEqual(
    TextTasks,
  );
});

test("グループ列が2列なら文章分類だけに複数指定を示す", () => {
  const columns = { ...Messages, 著者: Group, 部署: Group };
  expect(LearningInput.collectCandidates({ source: "文章", columns })).toEqual([
    { task: "文章分類", gaps: [DuplicateGroup] },
    Generation,
  ]);
});

test("系列ID列が1列なら時系列予測を選べる", () => {
  const columns = { ...Readings, 観測所: Series };
  expect(
    LearningInput.collectCandidates({ source: "時系列", columns }),
  ).toEqual(ForecastTasks);
});

test("系列ID列が2列なら時系列予測に複数指定を示す", () => {
  const columns = { ...Readings, 観測所: Series, 機器: Series };
  expect(
    LearningInput.collectCandidates({ source: "時系列", columns }),
  ).toEqual([
    { task: "時系列予測", gaps: [{ reason: "複数指定", role: "系列ID" }] },
  ]);
});

test("話者IDだけでは録音と正解文の両方が足りない", () => {
  expect(
    LearningInput.collectCandidates({ source: "音声", columns: Speaker }),
  ).toEqual([
    {
      task: "文字起こし",
      gaps: [
        { reason: "不足", role: "録音", expected: "録音" },
        { reason: "不足", role: "正解文", expected: "文字列" },
      ],
    },
  ]);
});

test("録音と正解文が揃っても話者IDが日時型なら型違いを示す", () => {
  const columns = {
    ...Speech,
    発言者: { role: "話者ID", kind: "日時" },
  } as const;
  expect(LearningInput.collectCandidates({ source: "音声", columns })).toEqual([
    {
      task: "文字起こし",
      gaps: [{ reason: "型違い", role: "話者ID", expected: "ID" }],
    },
  ]);
});
