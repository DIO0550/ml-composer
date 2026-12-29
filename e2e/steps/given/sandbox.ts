import { Given } from "@cucumber/cucumber";
import type { BrowserWorld } from "../../support/browser.ts";

Given<BrowserWorld>(
  "仕様書の目次からサンドボックス設定を開く",
  async function () {
    await this.page
      .getByRole("link", { name: /学習前に権限を確認する/ })
      .click();
    await this.page.locator("#sbspace").waitFor();
  },
);
