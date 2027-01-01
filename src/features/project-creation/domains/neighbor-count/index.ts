import { Result } from "@/utils/result";

/** 投票に使う近傍数。 */
export type NeighborCount = Readonly<{ k: number }>;

export const NeighborCount = {
  /**
   * 投票に使える近傍数を作る。
   * @param k 編集した近傍数
   * @returns 近傍数、または安全な整数かつ正の奇数でない場合の不備
   */
  create(
    k: number,
  ): Result<
    NeighborCount,
    Readonly<{ status: "incompatible"; reason: "invalidNeighborCount" }>
  > {
    const valid = Number.isSafeInteger(k) && k > 0 && k % 2 === 1;
    if (!valid) {
      return Result.err({
        status: "incompatible",
        reason: "invalidNeighborCount",
      });
    }
    return Result.ok({ k });
  },
} as const;
