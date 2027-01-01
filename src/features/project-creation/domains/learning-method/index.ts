import { Option } from "@/utils/option";
import { Result } from "@/utils/result";
import {
  LearningInput,
  type LearningTask,
  type TaskGap,
} from "../learning-input";
import {
  type Model,
  Models,
  type SelectionError,
  type TrainingOptions,
  type TrainingPlan,
  TrainingSelection,
} from "../training-selection";

export type { TrainingPlan, TrainingSelection } from "../training-selection";

/** タスクに対して検査する手法。未検証の手法も区別する。 */
export type LearningMethod = Readonly<{
  task: LearningTask;
  model: Model["model"] | "unverified";
}>;

type Unavailable =
  | Readonly<{ status: "unverified"; reason: "unverifiedMethod" }>
  | Readonly<{ status: "incompatible"; reason: "taskMismatch" }>;

/** 手法の適合状況と、設定ごとの選択肢と根拠。 */
export type MethodOptions = Unavailable | TrainingOptions;

/** 選択した手法や入力、個別の設定が学習に使えない原因。 */
export type TrainingError =
  | Unavailable
  | Readonly<{ status: "incompatible"; reason: "sourceMismatch" }>
  | Readonly<{
      status: "incompatible";
      reason: "invalidColumns";
      gaps: readonly TaskGap[];
    }>
  | SelectionError;

/**
 * タスクと手法の組を照合する。
 * @param method 検査するタスクと手法
 * @returns 手法の定義、または手法が未検証かタスクが合わない理由
 */
function resolveModel(method: LearningMethod): Result<Model, Unavailable> {
  const found = Option.fromNullable(
    Object.values(Models).find((model) => model.model === method.model),
  );
  if (!Option.isSome(found)) {
    return Result.err({ status: "unverified", reason: "unverifiedMethod" });
  }
  if (found.value.task !== method.task) {
    return Result.err({ status: "incompatible", reason: "taskMismatch" });
  }
  return Result.ok(found.value);
}

export const LearningMethod = {
  /**
   * 手法の定義から対応するタスクとモデル名を取り出す。
   * @param model 選択した手法の定義
   * @returns 編集用のタスクと手法
   */
  fromModel<M extends Model>(model: M): Pick<M, "task" | "model"> {
    return { task: model.task, model: model.model };
  },
  /**
   * タスクと手法に応じた設定の候補を返す。
   * @param method 検査するタスクと手法
   * @returns 設定ごとの候補、または選べない理由
   */
  collectOptions(method: LearningMethod): MethodOptions {
    const model = resolveModel(method);
    return Result.isOk(model)
      ? TrainingSelection.collectOptions(model.value)
      : model.error;
  },
  /**
   * 入力と各設定を照合して学習条件を組み立てる。
   * @param method 選択したタスクと手法
   * @param input 列の役割と型を割り当てた入力
   * @param selection 検査前の設定
   * @returns 適合した学習条件、または学習を止める理由
   */
  toTrainingPlan(
    method: LearningMethod,
    input: LearningInput,
    selection: TrainingSelection,
  ): Result<TrainingPlan, TrainingError> {
    const model = resolveModel(method);
    if (!Result.isOk(model)) {
      return model;
    }
    const candidate = Option.fromNullable(
      LearningInput.collectCandidates(input).find(
        ({ task }) => task === method.task,
      ),
    );
    if (!Option.isSome(candidate)) {
      return Result.err({ status: "incompatible", reason: "sourceMismatch" });
    }
    const { gaps } = candidate.value;
    if (gaps.length > 0) {
      return Result.err({
        status: "incompatible",
        reason: "invalidColumns",
        gaps,
      });
    }

    return TrainingSelection.toTrainingPlan(selection, model.value);
  },
} as const;
