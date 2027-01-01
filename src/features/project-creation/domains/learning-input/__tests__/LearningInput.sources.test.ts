import { expect, test } from "vitest";
import { LearningInput } from "../index";

const Body = { 便り: { role: "body", kind: "text" } } as const;
const Messages = {
  ...Body,
  分野: { role: "target", kind: "multiclassLabel" },
} as const;
const Photos = {
  保管先: { role: "imagePath", kind: "imagePath" },
  合否: { role: "target", kind: "binaryLabel" },
} as const;
const Readings = {
  受信時刻: { role: "timestamp", kind: "timestamp" },
  気圧: { role: "forecastTarget", kind: "numeric" },
} as const;
const Speech = {
  音源: { role: "recording", kind: "recording" },
  書き起こし: { role: "transcript", kind: "text" },
} as const;
const Speaker = { 発言者: { role: "speakerId", kind: "text" } } as const;
const Group = { role: "group", kind: "numeric" } as const;
const Series = { role: "seriesId", kind: "text" } as const;
const Generation = { task: "textGeneration", gaps: [] } as const;
const TextTasks = [
  { task: "textClassification", gaps: [] },
  Generation,
] as const;
const ImageTasks = [{ task: "imageClassification", gaps: [] }] as const;
const ForecastTasks = [{ task: "forecasting", gaps: [] }] as const;
const MissingLabel = { reason: "missing", role: "target", expected: "label" };
const DuplicateGroup = { reason: "multiple", role: "group" };

test("本文だけの文章では生成だけを選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "text", columns: Body }),
  ).toEqual([{ task: "textClassification", gaps: [MissingLabel] }, Generation]);
});

test("任意の名前の本文と多クラスの正解で文章分類と生成を選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "text", columns: Messages }),
  ).toEqual(TextTasks);
});

test("文章の本文と正解がないと分類の不足を両方示す", () => {
  const missingBody = { reason: "missing", role: "body", expected: "text" };
  expect(
    LearningInput.collectCandidates({ source: "text", columns: {} }),
  ).toEqual([
    { task: "textClassification", gaps: [missingBody, MissingLabel] },
    { task: "textGeneration", gaps: [missingBody] },
  ]);
});

test("画像パスと二値の正解で画像分類だけを選べる", () => {
  expect(
    LearningInput.collectCandidates({ source: "image", columns: Photos }),
  ).toEqual(ImageTasks);
});

test("画像パスが無く数値が正解なら両方の理由を示す", () => {
  const columns = { 重さ: { role: "target", kind: "numeric" } } as const;
  expect(LearningInput.collectCandidates({ source: "image", columns })).toEqual(
    [
      {
        task: "imageClassification",
        gaps: [
          { reason: "missing", role: "imagePath", expected: "imagePath" },
          { reason: "typeMismatch", role: "target", expected: "label" },
        ],
      },
    ],
  );
});

test("日時と数値の予測対象があれば系列IDなしで予測を選べる", () => {
  expect(
    LearningInput.collectCandidates({
      source: "timeSeries",
      columns: Readings,
    }),
  ).toEqual(ForecastTasks);
});

test("日時が無く予測対象が文章なら両方の理由を示す", () => {
  const columns = { 予報: { role: "forecastTarget", kind: "text" } } as const;
  expect(
    LearningInput.collectCandidates({ source: "timeSeries", columns }),
  ).toEqual([
    {
      task: "forecasting",
      gaps: [
        { reason: "missing", role: "timestamp", expected: "timestamp" },
        { reason: "typeMismatch", role: "forecastTarget", expected: "numeric" },
      ],
    },
  ]);
});

test("録音と正解文だけでは話者IDが足りない", () => {
  expect(
    LearningInput.collectCandidates({ source: "audio", columns: Speech }),
  ).toEqual([
    {
      task: "transcription",
      gaps: [{ reason: "missing", role: "speakerId", expected: "id" }],
    },
  ]);
});

test("録音と正解文と話者IDで文字起こしだけを選べる", () => {
  const columns = { ...Speech, ...Speaker };
  expect(LearningInput.collectCandidates({ source: "audio", columns })).toEqual(
    [{ task: "transcription", gaps: [] }],
  );
});

test("グループ列が1列なら画像分類を選べる", () => {
  const columns = { ...Photos, 撮影者: Group };
  expect(LearningInput.collectCandidates({ source: "image", columns })).toEqual(
    ImageTasks,
  );
});

test("グループ列が2列なら画像分類に複数指定を示す", () => {
  const columns = { ...Photos, 撮影者: Group, 被写体: Group };
  expect(LearningInput.collectCandidates({ source: "image", columns })).toEqual(
    [{ task: "imageClassification", gaps: [DuplicateGroup] }],
  );
});

test("グループ列が1列なら文章分類と生成を選べる", () => {
  const columns = { ...Messages, 著者: Group };
  expect(LearningInput.collectCandidates({ source: "text", columns })).toEqual(
    TextTasks,
  );
});

test("グループ列が2列なら文章分類だけに複数指定を示す", () => {
  const columns = { ...Messages, 著者: Group, 部署: Group };
  expect(LearningInput.collectCandidates({ source: "text", columns })).toEqual([
    { task: "textClassification", gaps: [DuplicateGroup] },
    Generation,
  ]);
});

test("系列ID列が1列なら時系列予測を選べる", () => {
  const columns = { ...Readings, 観測所: Series };
  expect(
    LearningInput.collectCandidates({ source: "timeSeries", columns }),
  ).toEqual(ForecastTasks);
});

test("系列ID列が2列なら時系列予測に複数指定を示す", () => {
  const columns = { ...Readings, 観測所: Series, 機器: Series };
  expect(
    LearningInput.collectCandidates({ source: "timeSeries", columns }),
  ).toEqual([
    { task: "forecasting", gaps: [{ reason: "multiple", role: "seriesId" }] },
  ]);
});

test("話者IDだけでは録音と正解文の両方が足りない", () => {
  expect(
    LearningInput.collectCandidates({ source: "audio", columns: Speaker }),
  ).toEqual([
    {
      task: "transcription",
      gaps: [
        { reason: "missing", role: "recording", expected: "recording" },
        { reason: "missing", role: "transcript", expected: "text" },
      ],
    },
  ]);
});

test("録音と正解文が揃っても話者IDが日時型なら型違いを示す", () => {
  const columns = {
    ...Speech,
    発言者: { role: "speakerId", kind: "timestamp" },
  } as const;
  expect(LearningInput.collectCandidates({ source: "audio", columns })).toEqual(
    [
      {
        task: "transcription",
        gaps: [{ reason: "typeMismatch", role: "speakerId", expected: "id" }],
      },
    ],
  );
});
