import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";
import { clearCart } from "../utils/clearCart.js";

// Kept local to this spec on purpose. Product 2 sits on the first carousel slide.
// BUG-007 - Product 3 is avoided: its recommended card shows the price where the name should be.
const recommendedProduct = { id: "2", name: "Men Tshirt", price: "Rs. 400" };

test("adds a recommended item to the cart with the right name and price", async ({
  page,
}) => {
  await blockThirdParty(page);
  await page.goto("/view_cart");
  await clearCart(page);

  await page.goto("/");

  // Scope to the carousel: the same data-product-id also appears in the Features grid.
  const carousel = page.locator("#recommended-item-carousel");
  const productIdSelector = `[data-product-id="${recommendedProduct.id}"]`;
  const card = carousel
    .locator(".productinfo")
    .filter({ has: page.locator(productIdSelector) });
  const addButton = card.locator(productIdSelector);

  // The carousel rotates every 5 s and pauses on hover. If it has already moved on,
  // wait for the first slide to come back, then hover to hold it in place.
  await expect(card).toBeVisible({ timeout: 12_000 });
  await card.hover();

  await expect(card.locator("p")).toHaveText(recommendedProduct.name);
  await expect(card.locator("h2")).toHaveText(recommendedProduct.price);

  // and check it. A failure here points at the server rather than at the modal.
  const addToCartResponse = page.waitForResponse((response) =>
    response.url().includes(`/add_to_cart/${recommendedProduct.id}`),
  );
  await addButton.click();
  expect((await addToCartResponse).ok()).toBe(true);

  await page
    .locator("#cartModal")
    .getByRole("link", { name: "View Cart" })
    .click();

  await expect(page).toHaveURL(/\/view_cart$/);

  await expect(page.locator("#cart_info_table tbody tr")).toHaveCount(1);
  const row = page.locator(`#product-${recommendedProduct.id}`);
  await expect(row.locator(".cart_description h4 a")).toHaveText(
    recommendedProduct.name,
  );
  await expect(row.locator(".cart_price p")).toHaveText(
    recommendedProduct.price,
  );
  await expect(row.locator(".cart_quantity button")).toHaveText("1");
});
