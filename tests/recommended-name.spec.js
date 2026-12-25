import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";

test("recommended product 3 shows its name", async ({ page }) => {
  await blockThirdParty(page);
  await page.goto("/");

  const carousel = page.locator("#recommended-item-carousel");
  const productIdSelector = `[data-product-id="3"]`;
  const card = carousel
    .locator(".productinfo")
    .filter({ has: page.locator(productIdSelector) });

  await expect(card).toBeVisible({ timeout: 12_000 });
  await card.hover();
  //this is relation to BUG-007 - the card shows the price where the name should be
  await expect(card.locator("p")).toHaveText("Sleeveless Dress");
});
