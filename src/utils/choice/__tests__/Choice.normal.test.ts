import { expect, test } from "vitest";
import { Choice } from "../index";

test("候補が1件ならその値に固定する", () => {
  expect(Choice.create(["blue"])).toStrictEqual({
    status: "fixed",
    values: ["blue"],
    reason: "singleChoice",
  });
});

test("候補が2件なら入力順のまま選択できる", () => {
  expect(Choice.create(["red", "blue"])).toStrictEqual({
    status: "editable",
    values: ["red", "blue"],
    reason: "multipleChoices",
  });
});

test("候補が3件ならすべて入力順のまま選択できる", () => {
  expect(Choice.create([2, 3, 1])).toStrictEqual({
    status: "editable",
    values: [2, 3, 1],
    reason: "multipleChoices",
  });
});
