import { type ReactElement, useId } from "react";
import type { ValueOf } from "@/types/ValueOf";
import "./project-purpose-selector.css";

/** プロジェクト作成時に選べる用途。 */
export const ProjectPurposes = {
  Tabular: "表データ",
  Audio: "音声",
} as const;

/** 選択値と変更通知に共通の用途。 */
export type ProjectPurpose = ValueOf<typeof ProjectPurposes>;

// Object.values(ProjectPurposes) では Storybook が追加するメタデータまで候補に混ざる。
const PurposeTiles = [
  {
    purpose: ProjectPurposes.Tabular,
    iconPath: "M3 4h18v16H3ZM3 9h18M3 14h18M9 4v16",
    description: "特徴量と設定の組み合わせ",
  },
  {
    purpose: ProjectPurposes.Audio,
    iconPath: "M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 9v6",
    description: "録音と正解文で追加学習",
  },
] as const;

type Props = Readonly<{
  selected: ProjectPurpose;
  onChange: (purpose: ProjectPurpose) => void;
}>;

/**
 * 作成するプロジェクトの用途を一つ選ぶ。
 * @returns 用途の入力欄
 */
export function ProjectPurposeSelector({
  selected,
  onChange,
}: Props): ReactElement {
  const name = useId();
  return (
    <fieldset className="project-purpose-selector">
      <legend>何を学習させますか？</legend>
      <div>
        {PurposeTiles.map(({ purpose, iconPath, description }) => (
          <label key={purpose}>
            <input
              aria-label={purpose}
              aria-describedby={`${name}-${purpose}`}
              type="radio"
              name={name}
              value={purpose}
              checked={selected === purpose}
              onChange={() => onChange(purpose)}
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={iconPath} />
            </svg>
            <strong>{purpose}</strong>
            <span id={`${name}-${purpose}`}>{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
