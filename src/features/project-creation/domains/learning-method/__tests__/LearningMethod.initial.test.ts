import { expect, test } from "vitest";
import { Models } from "../../training-selection";
import { LearningMethod } from "../index";

test("LoRAの手法定義からタスクとモデル名だけを取り出す", () => {
  expect(LearningMethod.fromModel(Models.Lora)).toStrictEqual({
    task: "textGeneration",
    model: "lora",
  });
});
