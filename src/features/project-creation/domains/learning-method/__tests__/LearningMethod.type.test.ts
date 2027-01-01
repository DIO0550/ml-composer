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

test("固定の主指標は候補を一つだけ持つ", () => {
  type Metric = Extract<MethodOptions, { status: "適合" }>["metric"];
  type Fixed = Extract<Metric, { status: "固定" }>;
  expectTypeOf<Fixed["values"]["length"]>().toEqualTypeOf<1>();
  expectTypeOf<readonly ["RMSE"]>().toExtend<Fixed["values"]>();
  expectTypeOf<readonly ["Adam"]>().not.toExtend<Fixed["values"]>();
});

test("損失と最適化だけが対象外になり得る", () => {
  type Options = Extract<MethodOptions, { status: "適合" }>;
  type RequiredSetting = "preprocessing" | "training" | "metric";
  expectTypeOf<"対象外">().toExtend<TrainingSelection["loss"]>();
  expectTypeOf<"対象外">().toExtend<TrainingSelection["optimizer"]>();
  expectTypeOf<"対象外">().not.toExtend<TrainingSelection[RequiredSetting]>();
  expectTypeOf<"対象外">().toExtend<Options["loss"]["status"]>();
  expectTypeOf<"対象外">().toExtend<Options["optimizer"]["status"]>();
  expectTypeOf<"対象外">().not.toExtend<Options[RequiredSetting]["status"]>();
});

test("k-meansの学習条件はクラスタ内二乗和を持ち最適化を含まない", () => {
  type KMeans = Extract<TrainingPlan, { model: "k-means" }>;
  expectTypeOf<KMeans["loss"]>().toEqualTypeOf<"クラスタ内二乗和">();
  expectTypeOf<"optimizer">().not.toExtend<keyof KMeans>();
});

test("勾配更新のない手法には最適化を指定できる学習条件が存在しない", () => {
  type WithoutGradient =
    | "k-means"
    | "k近傍法"
    | "決定木"
    | "直近値"
    | "リッジ回帰";
  expectTypeOf<
    Extract<TrainingPlan, { model: WithoutGradient; optimizer: unknown }>
  >().toBeNever();
});
