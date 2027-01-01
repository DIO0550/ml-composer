import { expect, test } from "vitest";
import { LearningSourceLabels } from "../index";

test("入力形式の識別子を画面の日本語名に対応付ける", () => {
  expect(LearningSourceLabels).toEqual({
    tabular: "表データ",
    image: "画像",
    text: "文章",
    timeSeries: "時系列",
    audio: "音声",
  });
});
