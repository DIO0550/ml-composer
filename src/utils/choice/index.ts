import type { SingleElementArray } from "@/types/SingleElementArray";
import type { TwoOrMoreArray } from "@/types/TwoOrMoreArray";

/** 候補の数に応じた選択の可否とその理由。 */
export type Choice<T> =
  | Readonly<{
      status: "editable";
      values: TwoOrMoreArray<T>;
      reason: "multipleChoices";
    }>
  | Readonly<{
      status: "fixed";
      values: SingleElementArray<T>;
      reason: "singleChoice";
    }>;

/**
 * 候補が一つだけか判定する。
 * @param values 一つ以上の候補
 * @returns 候補が一つなら true
 */
function isFixed<T>(
  values: Choice<T>["values"],
): values is SingleElementArray<T> {
  return values.length === 1;
}

export const Choice = {
  /**
   * 候補の数から選択の余地を判定する。
   * @param values 一つ以上の候補
   * @returns 固定値または変更可能な候補
   */
  create<T>(values: Choice<T>["values"]): Choice<T> {
    if (isFixed(values)) {
      return { status: "fixed", values, reason: "singleChoice" };
    }
    return { status: "editable", values, reason: "multipleChoices" };
  },
} as const;
