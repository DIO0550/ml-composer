import type { ValueOf } from "@/types/ValueOf";

/** 一つの列に割り当てる役割。 */
export const ColumnRoles = {
  Unassigned: "unassigned",
  Identifier: "identifier",
  Feature: "feature",
  Target: "target",
  Body: "body",
  ImagePath: "imagePath",
  Group: "group",
  Timestamp: "timestamp",
  ForecastTarget: "forecastTarget",
  SeriesId: "seriesId",
  Recording: "recording",
  Transcript: "transcript",
  SpeakerId: "speakerId",
} as const;

/** 列に指定した用途。未割当も区別する。 */
export type ColumnRole = ValueOf<typeof ColumnRoles>;

/** 元データの検査で区別した列の型。 */
export const ColumnKinds = {
  Numeric: "numeric",
  BinaryLabel: "binaryLabel",
  MulticlassLabel: "multiclassLabel",
  Text: "text",
  Timestamp: "timestamp",
  ImagePath: "imagePath",
  Recording: "recording",
} as const;

/** 役割との適合を調べるための列の型。 */
export type ColumnKind = ValueOf<typeof ColumnKinds>;

/** 列識別子ごとに割り当てた役割と列の型。 */
export type ColumnAssignment = Readonly<
  Record<string, Readonly<{ role: ColumnRole; kind: ColumnKind }>>
>;

/** タスクを選ぶために修正が必要な役割とその理由。 */
export type TaskGap =
  | Readonly<{
      reason: "missing" | "typeMismatch";
      role: ColumnRole;
      expected: ColumnKind | "label" | "id";
    }>
  | Readonly<{ reason: "multiple"; role: ColumnRole }>;

/** タスクが一つの役割に求める型と列数。 */
export type ColumnRequirement = Readonly<{
  role: ColumnRole;
  expected: ColumnKind | "label" | "id";
  count: "oneOrMore" | "one" | "optional";
}>;

/**
 * 列の型が役割の要求を満たすかを調べる。
 * @param kind 割り当てた列の型
 * @param expected タスクが要求する型
 * @returns 要求を満たすときに true
 */
function isCompatibleKind(
  kind: ColumnKind,
  expected: ColumnRequirement["expected"],
): boolean {
  if (expected === "label") {
    return kind === "binaryLabel" || kind === "multiclassLabel";
  }
  if (expected === "id") {
    return kind === "numeric" || kind === "text";
  }
  return kind === expected;
}

/**
 * 一つの役割に割り当てた列の数と型を照合する。
 * @param columns 現在の列の割り当て
 * @returns 修正が必要な項目。条件を満たす場合は空配列
 */
function collectRoleGaps(
  columns: readonly ColumnAssignment[string][],
  { role, expected, count }: ColumnRequirement,
): readonly TaskGap[] {
  const assigned = columns.filter((column) => column.role === role);
  if (assigned.length === 0) {
    return count === "optional" ? [] : [{ reason: "missing", role, expected }];
  }

  const exceedsColumnLimit = count !== "oneOrMore" && assigned.length > 1;
  if (exceedsColumnLimit) {
    return [{ reason: "multiple", role }];
  }

  if (assigned.some((column) => !isCompatibleKind(column.kind, expected))) {
    return [{ reason: "typeMismatch", role, expected }];
  }

  return [];
}

export const ColumnAssignment = {
  /**
   * 元の列から役割と型だけを取り出し、列ごとに新しい割り当てを作る。
   * @param columns 列識別子ごとの割り当て
   * @returns 元の列に付随する情報を含まない割り当て
   */
  create(columns: ColumnAssignment): ColumnAssignment {
    return Object.fromEntries(
      Object.entries(columns).map(([name, { role, kind }]) => [
        name,
        { role, kind },
      ]),
    );
  },
  /**
   * 役割ごとに列数と型を照合する。
   * @param columns 現在の列の割り当て
   * @param requirements タスクが求める列の条件
   * @returns 条件を満たさない項目を要求順に並べたもの
   */
  collectGaps(
    columns: readonly ColumnAssignment[string][],
    requirements: readonly ColumnRequirement[],
  ): readonly TaskGap[] {
    return requirements.flatMap((requirement) =>
      collectRoleGaps(columns, requirement),
    );
  },
} as const;
