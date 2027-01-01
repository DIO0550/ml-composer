import { expectTypeOf, test } from "vitest";
import type { SelectionOf } from "../SelectionOf";

test("空のタプルの項目だけを除き、候補から選んだ値と識別子を読み取り専用にする", () => {
  type Candidates = {
    kind: "circle";
    radius: readonly [1, 2];
    color: readonly ["red"];
    label: readonly string[];
    width: readonly [];
  };
  expectTypeOf<SelectionOf<Candidates>>().toEqualTypeOf<{
    readonly kind: "circle";
    readonly radius: 1 | 2;
    readonly color: "red";
    readonly label: string;
  }>();
});

test("直和の各枝で識別子と選べる項目の対応を保つ", () => {
  type Candidates =
    | { kind: "circle"; size: readonly [1, 2]; width: readonly [] }
    | { kind: "rectangle"; size: readonly [3]; width: readonly [4, 5] };
  expectTypeOf<SelectionOf<Candidates>>().toEqualTypeOf<
    | { readonly kind: "circle"; readonly size: 1 | 2 }
    | { readonly kind: "rectangle"; readonly size: 3; readonly width: 4 | 5 }
  >();
});
