import { type ReactElement, useId } from "react";
import {
  type LearningSource as InputDataKind,
  LearningSources as InputDataKinds,
} from "../../domains/learning-input";
import { LearningSourceLabels } from "../../presentation/learning-labels";
import "./input-data-selector.css";

export { type InputDataKind, InputDataKinds };

// Object.values(InputDataKinds) では Storybook が追加するメタデータまで候補に混ざる。
const InputTiles = [
  {
    kind: InputDataKinds.Tabular,
    iconPath: "M3 4h18v16H3ZM3 9h18M3 14h18M9 4v16",
    description: "行と列で表した値",
  },
  {
    kind: InputDataKinds.Image,
    iconPath:
      "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-6 5 6M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
    description: "写真やイラスト",
  },
  {
    kind: InputDataKinds.Text,
    iconPath: "M5 3h10l4 4v14H5ZM14 3v5h5M8.5 12h7M8.5 16h5",
    description: "文書やメッセージ",
  },
  {
    kind: InputDataKinds.TimeSeries,
    iconPath: "M3 3v17h18M6 15l4-6 4 3 6-8",
    description: "時刻ごとの測定値",
  },
  {
    kind: InputDataKinds.Audio,
    iconPath: "M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 9v6",
    description: "会話や朗読の録音",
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
      <legend>データの種類</legend>
      <div>
        {InputTiles.map(({ kind, iconPath, description }) => (
          <label key={kind}>
            <input
              aria-label={LearningSourceLabels[kind]}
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
            <strong>{LearningSourceLabels[kind]}</strong>
            <span id={`${name}-${kind}`}>{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
