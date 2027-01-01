import { expect, test } from "vitest";
import { Result } from "@/utils/result";
import { NeighborCount } from "../index";

test.each([
  1,
  7,
  Number.MAX_SAFE_INTEGER,
])("安全な正の奇数 %s を近傍数に使える", (k) => {
  expect(NeighborCount.create(k)).toEqual(Result.ok({ k }));
});

test.each([
  0,
  -3,
  2,
  1.5,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.MAX_SAFE_INTEGER + 1,
])("安全な正の奇数でない %s は近傍数に使えない", (k) => {
  expect(NeighborCount.create(k)).toEqual(
    Result.err({ status: "incompatible", reason: "invalidNeighborCount" }),
  );
});
