import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";

// Known app bug: see BUG-007 in BUG_REPORTS.md. In the recommended items
// carousel, product 3's name <p> renders the price ("Rs. 1000") instead of
// "Sleeveless Dress". test.fail() keeps the test running and expects it to fail,
// so it will start failing (and flag the fix) once the bug is resolved. At that
// point, change test.fail back to test.
test.fail("recommended product 3 shows its name", async ({ page }) => {
  await blockThirdParty(page);
  await page.goto("/");

  const carousel = page.locator("#recommended-item-carousel");
  const productIdSelector = `[data-product-id="3"]`;
  const card = carousel
    .locator(".productinfo")
    .filter({ has: page.locator(productIdSelector) });

  await expect(card).toBeVisible({ timeout: 12_000 });
  await card.hover();
  await expect(card.locator("p")).toHaveText("Sleeveless Dress");
});
