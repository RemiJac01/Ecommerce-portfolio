import { test, expect } from "../fixtures/base.js";
import { LoginPage } from "../pages/LoginPage.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";
import { testUser } from "../test_data/data.js";

const invalidLogins = [
  {
    username: "incorrect@email.com",
    password: "PW123",
    error: "Your email or password is incorrect!",
  },
  {
    username: "PWtest@PW.com",
    password: "PW123456",
    error: "Your email or password is incorrect!",
  },
];

for (const arrayData of invalidLogins) {
  test(`Incorrect UN & PW tests for ${arrayData.username}`, async ({
    page,
  }) => {
    await blockThirdParty(page);
    await page.goto("/login");
    const loginActions = new LoginPage(page);
    await loginActions.login(arrayData.username, arrayData.password);
    await expect(page.getByText(arrayData.error)).toBeVisible();
  });
}

test("Login", async ({ page }) => {
  await blockThirdParty(page);
  await page.goto("/login");
  const loginActions = new LoginPage(page);
  await loginActions.login(testUser.email, testUser.password);
  await expect(page).toHaveURL(/automationexercise\.com\/$/);
  await expect(page.getByText(`Logged in as ${testUser.name}`)).toBeVisible();
  await expect(page.getByRole("link", { name: "Logout" })).toBeVisible();
});
