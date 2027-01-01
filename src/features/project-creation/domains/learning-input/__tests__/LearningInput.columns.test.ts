import { expect, test } from "vitest";
import { LearningInput } from "../index";

test("学習入力には入力形式と列の割り当てだけを取り込む", () => {
  const columns = {
    写真: { role: "imagePath", kind: "imagePath", missing: 2 },
  } as const;
  expect(LearningInput.create("image", columns)).toStrictEqual({
    source: "image",
    columns: { 写真: { role: "imagePath", kind: "imagePath" } },
  });
});

test("グループという名前でも識別子ならグループ列に数えない", () => {
  const input = LearningInput.create("text", {
    グループ: { role: "identifier", kind: "text" },
  });
  expect(LearningInput.hasGroup(input)).toBe(false);
});

test("著者にグループの役割を割り当てるとグループ列がある", () => {
  const input = LearningInput.create("text", {
    原稿: { role: "body", kind: "text" },
    著者: { role: "group", kind: "text" },
  });
  expect(LearningInput.hasGroup(input)).toBe(true);
});
