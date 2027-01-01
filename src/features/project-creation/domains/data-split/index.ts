import type { ValueOf } from "@/types/ValueOf";
import { Result } from "@/utils/result";
import { LearningInput } from "../learning-input";

/** 学習用と評価用のデータを分ける方針。 */
export const DataSplits = {
  Row: "row",
  FixedSample: "fixedSample",
  GroupWithDuplicates: "groupWithDuplicates",
  Duplicates: "duplicates",
  Chronological: "chronological",
  Speaker: "speaker",
  Document: "document",
} as const;

/** 実験で選択する分割方針。 */
export type DataSplit = ValueOf<typeof DataSplits>;

export const DataSplit = {
  /**
   * 重複を考慮する分割ではグループ列の有無も照合する。
   * @param split 選択した分割方針
   * @param input 分割する学習入力
   * @returns 実行に使う分割方針、またはグループ列との不一致
   */
  create(
    split: DataSplit,
    input: LearningInput,
  ): Result<
    DataSplit,
    Readonly<{ status: "incompatible"; reason: "groupSplitMismatch" }>
  > {
    const checksDuplicates =
      split === DataSplits.GroupWithDuplicates ||
      split === DataSplits.Duplicates;
    const mismatch =
      checksDuplicates &&
      LearningInput.hasGroup(input) !==
        (split === DataSplits.GroupWithDuplicates);
    if (mismatch) {
      return Result.err({
        status: "incompatible",
        reason: "groupSplitMismatch",
      });
    }
    return Result.ok(split);
  },
} as const;
