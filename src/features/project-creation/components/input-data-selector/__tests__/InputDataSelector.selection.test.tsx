import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test } from "vitest";
import { type InputDataKind, InputDataSelector } from "../index";

function setup(initial: InputDataKind) {
  const received: InputDataKind[] = [];
  const selector = (selected: InputDataKind) => (
    <InputDataSelector
      selected={selected}
      onChange={(kind) => received.push(kind)}
    />
  );
  const { rerender } = render(selector(initial));
  return {
    received,
    select: (name: InputDataKind) =>
      userEvent.click(screen.getByRole("radio", { name })),
    update: (selected: InputDataKind) => rerender(selector(selected)),
  };
}

function expectOnlySelected(name: InputDataKind) {
  const selected = screen.getByRole("radio", { name });
  expect(screen.getAllByRole("radio", { checked: true })).toEqual([selected]);
}

test("データの種類というグループで選択できる", () => {
  setup("表データ");

  const group = screen.getByRole("group", { name: "データの種類" });
  expect(within(group).getAllByRole("radio")).toEqual(
    screen.getAllByRole("radio"),
  );
});

test("画像の文字をクリックすると画像だけが一度通知される", async () => {
  const { received } = setup("表データ");

  await userEvent.click(screen.getByText("画像"));

  expect(received).toEqual(["画像"]);
});

test("文章の文字をクリックすると文章だけが一度通知される", async () => {
  const { received } = setup("表データ");

  await userEvent.click(screen.getByText("文章"));

  expect(received).toEqual(["文章"]);
});

test("時系列の文字をクリックすると時系列だけが一度通知される", async () => {
  const { received } = setup("表データ");

  await userEvent.click(screen.getByText("時系列"));

  expect(received).toEqual(["時系列"]);
});

test("表データを指定すると表データだけが選択される", () => {
  setup("表データ");

  expectOnlySelected("表データ");
  expect(screen.getAllByRole("radio")).toHaveLength(5);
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

test("表データから右矢印キーで画像へ移ると画像だけが一度通知される", async () => {
  const { received } = setup("表データ");
  const user = userEvent.setup();

  // 逆方向から入ると、グループが外れた場合は選択中の表データでなく末尾の音声にフォーカスする。
  await user.tab({ shift: true });
  await user.keyboard("{ArrowRight}");

  expect(received).toEqual(["画像"]);
});

test("選択済みの音声の文字を再クリックしても入力の種類は通知されない", async () => {
  const { received } = setup("音声");

  await userEvent.click(screen.getByText("音声"));

  expect(received).toEqual([]);
});

test("親が選択を文章に変えると文章だけが選択され、変更は通知されない", () => {
  const { update, received } = setup("表データ");

  update("文章");

  expectOnlySelected("文章");
  expect(received).toEqual([]);
});

test("親が5種類を順に指定すると毎回その種類だけが選択され、変更は通知されない", () => {
  const { update, received } = setup("音声");

  for (const kind of ["表データ", "画像", "文章", "時系列", "音声"] as const) {
    update(kind);
    expectOnlySelected(kind);
    expect(received).toEqual([]);
  }
});

test("5種類の選択肢にはそれぞれの入力例が説明として関連付けられる", () => {
  setup("表データ");

  const examples = {
    表データ: "行と列で表した値",
    画像: "写真やイラスト",
    文章: "文書やメッセージ",
    時系列: "時刻ごとの測定値",
    音声: "会話や朗読の録音",
  };
  for (const [name, example] of Object.entries(examples)) {
    expect(screen.getByRole("radio", { name, description: example })).toBe(
      screen.getByRole("radio", { name }),
    );
  }
});
