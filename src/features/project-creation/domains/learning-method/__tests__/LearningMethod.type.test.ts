import { expectTypeOf, test } from "vitest";
import type {
  LearningMethod,
  MethodOptions,
  TrainingPlan,
  TrainingSelection,
} from "../index";

test("未検証の選択は下書きに限り、学習条件には残せない", () => {
  expectTypeOf<LearningMethod["model"]>().not.toEqualTypeOf<string>();
  expectTypeOf<"未検証">().toExtend<TrainingSelection["metric"]>();
  expectTypeOf<"未検証">().not.toExtend<
    TrainingPlan["model"] | TrainingPlan["metric"]
  >();
});

test("変更可能な主指標には少なくとも二つの候補がある", () => {
  type Metric = Extract<MethodOptions, { status: "適合" }>["metric"];
  expectTypeOf<readonly ["F1"]>().not.toExtend<
    Extract<Metric, { status: "変更可能" }>["values"]
  >();
});

test("近傍法の学習条件には分類指標だけが入り損失と最適化はない", () => {
  type Neighbors = Extract<TrainingPlan, { model: "k近傍法" }>;
  expectTypeOf<Neighbors["metric"]>().toEqualTypeOf<"正解率" | "F1">();
  expectTypeOf<keyof Neighbors>().toEqualTypeOf<
    "task" | "model" | "preprocessing" | "training" | "metric"
  >();
});
