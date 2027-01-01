import type { ComponentProps } from "react";
import { expectTypeOf, test } from "vitest";
import type { LearningSource } from "../../../domains/learning-input";
import type { InputDataKind, InputDataSelector } from "../index";

test("選択値と通知する値は入力データの5種類に限られる", () => {
  type Props = ComponentProps<typeof InputDataSelector>;

  expectTypeOf<InputDataKind>().toEqualTypeOf<
    "tabular" | "image" | "text" | "timeSeries" | "audio"
  >();
  expectTypeOf<InputDataKind>().toEqualTypeOf<LearningSource>();
  expectTypeOf<Props["selected"]>().toEqualTypeOf<LearningSource>();
  expectTypeOf<Props["onChange"]>().toEqualTypeOf<
    (kind: LearningSource) => void
  >();
});
