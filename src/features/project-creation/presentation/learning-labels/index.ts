import type { LearningSource } from "../../domains/learning-input";

/** 入力形式ごとの表示名。 */
export const LearningSourceLabels = {
  tabular: "表データ",
  image: "画像",
  text: "文章",
  timeSeries: "時系列",
  audio: "音声",
} as const satisfies Record<LearningSource, string>;
