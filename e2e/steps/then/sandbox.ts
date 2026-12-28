import assert from "node:assert/strict";
import { Then } from "@cucumber/cucumber";
import type { BrowserWorld } from "../../support/browser.ts";

Then<BrowserWorld>(
  "判定は「{}」と表示される",
  async function (expected: string) {
    const labels = this.page.locator(".sbok:visible b, .sbno:visible b");
    assert.deepEqual(await labels.allTextContents(), [expected]);
  },
);
