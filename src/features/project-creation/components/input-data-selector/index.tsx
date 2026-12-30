import { type ReactElement, useId } from "react";
import type { ValueOf } from "@/types/ValueOf";
import "./input-data-selector.css";

/** プロジェクトの入力データの種類。 */
export const InputDataKinds = {
  Tabular: "表データ",
  Image: "画像",
  Text: "文章",
  TimeSeries: "時系列",
  Audio: "音声",
} as const;

/** 選択値と変更通知に共通の入力データの種類。 */
export type InputDataKind = ValueOf<typeof InputDataKinds>;

// Object.values(InputDataKinds) では Storybook が追加するメタデータまで候補に混ざる。
const InputTiles = [
  {
    kind: InputDataKinds.Tabular,
    iconPath: "M3 4h18v16H3ZM3 9h18M3 14h18M9 4v16",
    description: "特徴量と設定の組み合わせ",
  },
  {
    kind: InputDataKinds.Audio,
    iconPath: "M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 9v6",
    description: "録音と正解文で追加学習",
  },
] as const;

type Props = Readonly<{
  selected: InputDataKind;
  onChange: (kind: InputDataKind) => void;
}>;

/**
 * 入力データの種類を一つ選ぶ。
 * @returns データの種類の選択欄
 */
export function InputDataSelector({ selected, onChange }: Props): ReactElement {
  const name = useId();
  return (
    <fieldset className="input-data-selector">
      <legend>何を学習させますか？</legend>
      <div>
        {InputTiles.map(({ kind, iconPath, description }) => (
          <label key={kind}>
            <input
              aria-label={kind}
              aria-describedby={`${name}-${kind}`}
              type="radio"
              name={name}
              value={kind}
              checked={selected === kind}
              onChange={() => onChange(kind)}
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
            <strong>{kind}</strong>
            <span id={`${name}-${kind}`}>{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
