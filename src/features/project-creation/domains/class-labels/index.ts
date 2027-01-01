import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";
import { Result } from "@/utils/result";

/** 分類に使う、空欄と重複のないラベルの並び。 */
export type ClassLabels = Readonly<{ labels: TwoOrMoreArray<string> }>;

export const ClassLabels = {
  /**
   * 各ラベルの前後の空白を除いて照合する。
   * @param values 編集した分類ラベル
   * @returns 正規化したラベル、または空欄か重複がある場合の不備
   */
  create(
    values: TwoOrMoreArray<string>,
  ): Result<
    ClassLabels,
    Readonly<{ status: "incompatible"; reason: "invalidClassLabels" }>
  > {
    const [first, second, ...rest] = values;
    const labels: TwoOrMoreArray<string> = [
      first.trim(),
      second.trim(),
      ...rest.map((label) => label.trim()),
    ];
    const invalid =
      labels.includes("") || new Set(labels).size !== labels.length;
    if (invalid) {
      return Result.err({
        status: "incompatible",
        reason: "invalidClassLabels",
      });
    }
    return Result.ok({ labels });
  },
  /**
   * 指定したラベルが分類候補に含まれるかを調べる。
   * @param classes 実行に使う分類ラベル
   * @param label 照合するラベル
   * @returns 分類候補にあれば true
   */
  contains(classes: ClassLabels, label: string): boolean {
    return classes.labels.includes(label);
  },
} as const;
