import { When } from "@cucumber/cucumber";
import type { BrowserWorld } from "../../support/browser.ts";

When<BrowserWorld>(
  "出力容量の上限を{int} GBに変更する",
  async function (limit: number) {
    await this.page.locator("#sbspace").fill(String(limit));
  },
);
