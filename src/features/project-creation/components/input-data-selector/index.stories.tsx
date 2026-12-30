import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useReducer } from "react";
import { type InputDataKind, InputDataKinds, InputDataSelector } from "./index";

const meta = {
  title: "features/project-creation/InputDataSelector",
  component: InputDataSelector,
} satisfies Meta<typeof InputDataSelector>;

export default meta;

type Selection = Readonly<{ selected: InputDataKind; count: number }>;

function SelectionExample(): ReactElement {
  const [{ selected, count }, onChange] = useReducer(
    ({ count }: Selection, selected: InputDataKind): Selection => ({
      selected,
      count: count + 1,
    }),
    { selected: InputDataKinds.Tabular, count: 0 },
  );
  return (
    <div style={{ width: "min(520px, 90vw)" }}>
      <InputDataSelector selected={selected} onChange={onChange} />
      <output
        style={{
          display: "block",
          marginTop: 20,
          color: "#53647c",
          font: "13px/1.6 system-ui, sans-serif",
        }}
      >
        変更通知　{count}件{count > 0 ? `　直近の用途　${selected}` : ""}
      </output>
    </div>
  );
}

export const Interactive: StoryObj<typeof InputDataSelector> = {
  name: "プロジェクトの用途を選ぶ",
  render: SelectionExample,
};
