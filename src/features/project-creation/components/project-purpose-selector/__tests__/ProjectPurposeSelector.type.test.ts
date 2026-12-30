import type { ComponentProps } from "react";
import { expectTypeOf, test } from "vitest";
import type { ProjectPurpose, ProjectPurposeSelector } from "../index";

test("選択値と通知する用途は表データか音声に限られる", () => {
  type Props = ComponentProps<typeof ProjectPurposeSelector>;

  expectTypeOf<ProjectPurpose>().toEqualTypeOf<"表データ" | "音声">();
  expectTypeOf<Props["selected"]>().toEqualTypeOf<ProjectPurpose>();
  expectTypeOf<Props["onChange"]>().toEqualTypeOf<
    (purpose: ProjectPurpose) => void
  >();
});
