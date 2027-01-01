import { expectTypeOf, test } from "vitest";
import type {
  LearningMethod,
  MethodOptions,
  TrainingPlan,
  TrainingSelection,
} from "../index";

test("未検証の選択は下書きに限り、学習条件には残せない", () => {
  expectTypeOf<LearningMethod["model"]>().not.toEqualTypeOf<string>();
  expectTypeOf<"unverified">().toExtend<TrainingSelection["metric"]>();
  expectTypeOf<"unverified">().not.toExtend<
    TrainingPlan["model"] | TrainingPlan["metric"]
  >();
});

test("変更可能な主指標には少なくとも二つの候補がある", () => {
  type Metric = Extract<MethodOptions, { status: "compatible" }>["metric"];
  expectTypeOf<readonly ["f1"]>().not.toExtend<
    Extract<Metric, { status: "editable" }>["values"]
  >();
});

test("近傍法の学習条件には分類指標だけが入り損失と最適化はない", () => {
  type Neighbors = Extract<TrainingPlan, { model: "neighbors" }>;
  expectTypeOf<Neighbors["metric"]>().toEqualTypeOf<"accuracy" | "f1">();
  expectTypeOf<keyof Neighbors>().toEqualTypeOf<
    "task" | "model" | "preprocessing" | "training" | "metric"
  >();
});

test("固定の主指標は候補を一つだけ持つ", () => {
  type Metric = Extract<MethodOptions, { status: "compatible" }>["metric"];
  type Fixed = Extract<Metric, { status: "fixed" }>;
  expectTypeOf<Fixed["values"]["length"]>().toEqualTypeOf<1>();
  expectTypeOf<readonly ["rmse"]>().toExtend<Fixed["values"]>();
  expectTypeOf<readonly ["adam"]>().not.toExtend<Fixed["values"]>();
});

test("損失と最適化だけが対象外になり得る", () => {
  type Options = Extract<MethodOptions, { status: "compatible" }>;
  type RequiredSetting = "preprocessing" | "training" | "metric";
  expectTypeOf<"inactive">().toExtend<TrainingSelection["loss"]>();
  expectTypeOf<"inactive">().toExtend<TrainingSelection["optimizer"]>();
  expectTypeOf<"inactive">().not.toExtend<TrainingSelection[RequiredSetting]>();
  expectTypeOf<"inactive">().toExtend<Options["loss"]["status"]>();
  expectTypeOf<"inactive">().toExtend<Options["optimizer"]["status"]>();
  expectTypeOf<"inactive">().not.toExtend<Options[RequiredSetting]["status"]>();
});

test("k-meansの学習条件はクラスタ内二乗和を持ち最適化を含まない", () => {
  type KMeans = Extract<TrainingPlan, { model: "kMeans" }>;
  expectTypeOf<KMeans["loss"]>().toEqualTypeOf<"withinClusterSse">();
  expectTypeOf<"optimizer">().not.toExtend<keyof KMeans>();
});

test("勾配更新のない手法には最適化を指定できる学習条件が存在しない", () => {
  type WithoutGradient =
    | "kMeans"
    | "neighbors"
    | "tree"
    | "lastValue"
    | "ridge";
  expectTypeOf<
    Extract<TrainingPlan, { model: WithoutGradient; optimizer: unknown }>
  >().toBeNever();
});
