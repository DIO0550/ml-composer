import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import { type ProjectPurpose, ProjectPurposeSelector } from "../index";

function setup(initial: ProjectPurpose) {
  const received: ProjectPurpose[] = [];
  const selector = (selected: ProjectPurpose) => (
    <ProjectPurposeSelector
      selected={selected}
      onChange={(purpose) => received.push(purpose)}
    />
  );
  const { rerender } = render(selector(initial));
  return {
    received,
    select: (name: ProjectPurpose) =>
      userEvent.click(screen.getByRole("radio", { name })),
    update: (selected: ProjectPurpose) => rerender(selector(selected)),
  };
}

function expectOnlySelected(name: ProjectPurpose) {
  const selected = screen.getByRole("radio", { name });
  expect(screen.getAllByRole("radio", { checked: true })).toEqual([selected]);
}

test("表データを指定すると表データだけが選択される", () => {
  setup("表データ");

  expectOnlySelected("表データ");
  expect(screen.getAllByRole("radio")).toHaveLength(2);
});

test("親が選択を音声に変えると音声だけが選択される", () => {
  const { update } = setup("表データ");

  update("音声");

  expectOnlySelected("音声");
});

test("表データから音声を選ぶと音声だけが一度通知される", async () => {
  const { select, received } = setup("表データ");

  await select("音声");

  expect(received).toEqual(["音声"]);
});

test("音声から表データを選ぶと表データだけが一度通知される", async () => {
  const { select, received } = setup("音声");

  await select("表データ");

  expect(received).toEqual(["表データ"]);
});

test("音声の文字をクリックすると音声だけが一度通知される", async () => {
  const { received } = setup("表データ");

  await userEvent.click(screen.getByText("音声"));

  expect(received).toEqual(["音声"]);
});

test("表データから右矢印キーで音声へ移ると音声だけが一度通知される", async () => {
  const { received } = setup("表データ");
  const user = userEvent.setup();

  // 逆方向から入ると、グループが外れた場合は選択中の表データでなく末尾の音声にフォーカスする。
  await user.tab({ shift: true });
  await user.keyboard("{ArrowRight}");

  expect(received).toEqual(["音声"]);
});

test("選択済みの音声の文字を再クリックしても用途は通知されない", async () => {
  const { received } = setup("音声");

  await userEvent.click(screen.getByText("音声"));

  expect(received).toEqual([]);
});
