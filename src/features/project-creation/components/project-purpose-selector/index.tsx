import type { ReactElement } from "react";
import type { ValueOf } from "@/types/ValueOf";

/** プロジェクト作成時に選べる用途。 */
export const ProjectPurposes = {
  Tabular: "表データ",
  Audio: "音声",
} as const;

/** 選択値と変更通知に共通の用途。 */
export type ProjectPurpose = ValueOf<typeof ProjectPurposes>;

type Props = Readonly<{
  selected: ProjectPurpose;
  onChange: (purpose: ProjectPurpose) => void;
}>;

/**
 * 作成するプロジェクトの用途を一つ選ぶ。
 * @returns 用途の入力欄
 */
export function ProjectPurposeSelector({
  selected: _selected,
  onChange: _onChange,
}: Props): ReactElement {
  return <fieldset />;
}
