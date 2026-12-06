import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";

test.describe("Test group", () => {
  test("seed", async ({ page }) => {
    await blockThirdParty(page);
    await page.goto("/product_details/5");
  });
});
