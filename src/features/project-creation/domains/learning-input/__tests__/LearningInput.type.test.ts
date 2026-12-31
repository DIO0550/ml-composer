import { expectTypeOf, test } from "vitest";
import type { InputDataKind } from "../../../components/input-data-selector";
import type { LearningInput, TaskCandidate, TaskGap } from "../index";

test("入力種類とタスクと役割と列型と理由の語彙は仕様の範囲に限られる", () => {
  type Column = LearningInput["columns"][string];

  expectTypeOf<LearningInput["source"]>().toEqualTypeOf<InputDataKind>();
  expectTypeOf<TaskCandidate["task"]>().toEqualTypeOf<
    | "2クラス分類"
    | "回帰"
    | "クラスタリング"
    | "画像分類"
    | "文章分類"
    | "文章生成"
    | "時系列予測"
    | "文字起こし"
  >();
  expectTypeOf<Column["role"]>().toEqualTypeOf<
    | "未割当"
    | "識別子"
    | "特徴量"
    | "正解"
    | "本文"
    | "画像パス"
    | "グループ"
    | "日時"
    | "予測対象"
    | "系列ID"
    | "録音"
    | "正解文"
    | "話者ID"
  >();
  expectTypeOf<Column["kind"]>().toEqualTypeOf<
    | "数値"
    | "二値ラベル"
    | "多クラスラベル"
    | "文字列"
    | "日時"
    | "画像パス"
    | "録音"
  >();
  expectTypeOf<TaskGap["reason"]>().toEqualTypeOf<
    "不足" | "型違い" | "複数指定"
  >();
  expectTypeOf<LearningInput["columns"]>().toEqualTypeOf<
    Readonly<Record<string, Readonly<Column>>>
  >();
  expectTypeOf<typeof LearningInput.collectCandidates>().returns.toEqualTypeOf<
    readonly TaskCandidate[]
  >();
  expectTypeOf<TaskCandidate["gaps"]>().toEqualTypeOf<readonly TaskGap[]>();
});
