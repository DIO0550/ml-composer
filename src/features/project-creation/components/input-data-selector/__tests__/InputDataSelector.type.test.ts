import type { ComponentProps } from "react";
import { expectTypeOf, test } from "vitest";
import type { InputDataKind, InputDataSelector } from "../index";

test("選択値と通知する値は入力データの5種類に限られる", () => {
  type Props = ComponentProps<typeof InputDataSelector>;

  expectTypeOf<InputDataKind>().toEqualTypeOf<
    "表データ" | "画像" | "文章" | "時系列" | "音声"
  >();
  expectTypeOf<Props["selected"]>().toEqualTypeOf<InputDataKind>();
  expectTypeOf<Props["onChange"]>().toEqualTypeOf<
    (kind: InputDataKind) => void
  >();
});
