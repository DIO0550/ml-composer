import { expectTypeOf, test } from "vitest";
import { Choice } from "../index";

test("候補が空になりうる配列から選択肢を作れない", () => {
  type Candidates = Parameters<typeof Choice.create<string>>[0];
  expectTypeOf<readonly []>().not.toExtend<Candidates>();
  expectTypeOf<readonly string[]>().not.toExtend<Candidates>();
});

test("候補のリテラル型を保つ", () => {
  const choice = Choice.create(["red", "blue"] as const);
  expectTypeOf(choice).toEqualTypeOf<Choice<"red" | "blue">>();
});

test("固定の選択肢に複数の候補を指定できない", () => {
  expectTypeOf<{
    status: "fixed";
    values: readonly ["red", "blue"];
    reason: "singleChoice";
  }>().not.toExtend<Choice<string>>();
});

test("変更可能な選択肢に候補を1件だけ指定できない", () => {
  expectTypeOf<{
    status: "editable";
    values: readonly ["red"];
    reason: "multipleChoices";
  }>().not.toExtend<Choice<string>>();
});

test("選択の可否と矛盾する理由を指定できない", () => {
  expectTypeOf<{
    status: "fixed";
    values: readonly ["red"];
    reason: "multipleChoices";
  }>().not.toExtend<Choice<string>>();
  expectTypeOf<{
    status: "editable";
    values: readonly ["red", "blue"];
    reason: "singleChoice";
  }>().not.toExtend<Choice<string>>();
});
