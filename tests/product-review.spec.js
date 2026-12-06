// spec: specs/product-review.md
// seed: tests/seed.spec.ts

import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";
import { productOne } from "../test_data/data.js";

const review = {
  name: "Test Reviewer",
  email: "reviewer@example.com",
  text: "Great product, would buy again.",
};
const successMessage = "Thank you for your review.";
const productUrl = new RegExp(`/product_details/${productOne.id}$`);

// #review-section always has zero height (its child is floated), so Playwright
// treats it as hidden. Assert on the message text inside it instead.
const successAlert = (page) =>
  page.locator("#review-section").getByText(successMessage, { exact: true });

// Each case sets the field values, which fields must be invalid and which has focus.
const emptyFieldCases = [
  {
    title: "all fields empty",
    values: { name: "", email: "", review: "" },
    invalid: ["name", "email", "review"],
    focused: "name",
  },
  {
    title: "name empty",
    values: { name: "", email: review.email, review: review.text },
    invalid: ["name"],
    focused: "name",
  },
  {
    title: "email empty",
    values: { name: review.name, email: "", review: review.text },
    invalid: ["email"],
    focused: "email",
  },
  {
    title: "review empty",
    values: { name: review.name, email: review.email, review: "" },
    invalid: ["review"],
    focused: "review",
  },
];

test.describe("Product review form", () => {
  test("Review form fields, placeholders and button are visible with correct attributes", async ({
    page,
  }) => {
    // 1. Go to the product page
    await blockThirdParty(page);
    await page.goto(`/product_details/${productOne.id}`);
    await expect(page).toHaveURL(productUrl);
    await expect(page.getByRole("heading", { name: "Blue Top" })).toBeVisible();

    // 2. Locate the review form and its fields
    await expect(
      page.getByRole("link", { name: "Write Your Review" }),
    ).toBeVisible();
    await expect(page.locator("#review-form")).toBeVisible();

    const nameField = page.locator("#review-form #name");
    await expect(nameField).toBeVisible();
    await expect(nameField).toHaveAttribute("type", "text");
    await expect(nameField).toHaveAttribute("placeholder", "Your Name");
    await expect(nameField).toHaveAttribute("required", "");
    await expect(nameField).toHaveValue("");

    const emailField = page.locator("#review-form #email");
    await expect(emailField).toBeVisible();
    await expect(emailField).toHaveAttribute("type", "email");
    await expect(emailField).toHaveAttribute("placeholder", "Email Address");
    await expect(emailField).toHaveAttribute("required", "");
    await expect(emailField).toHaveValue("");

    const reviewField = page.locator("#review-form #review");
    await expect(reviewField).toBeVisible();
    await expect(reviewField).toHaveAttribute(
      "placeholder",
      "Add Review Here!",
    );
    await expect(reviewField).toHaveAttribute("required", "");
    await expect(reviewField).toHaveValue("");

    const submitButton = page.locator("#button-review");
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeEnabled();
    await expect(submitButton).toHaveText("Submit");
  });

  test("Valid submission shows the exact success message", async ({ page }) => {
    // 1. Open the product page
    await blockThirdParty(page);
    await page.goto(`/product_details/${productOne.id}`);
    const message = successAlert(page);
    await expect(message).toBeHidden();

    // 2. Fill the form with valid data and submit
    await page.locator("#review-form #name").fill(review.name);
    await page.locator("#review-form #email").fill(review.email);
    await page.locator("#review-form #review").fill(review.text);
    await page.locator("#button-review").click();

    await expect(message).toBeVisible();
    await expect(page).toHaveURL(productUrl);
    for (const id of ["name", "email", "review"]) {
      expect(
        await page
          .locator(`#review-form #${id}`)
          .evaluate((el) => el.validity.valid),
      ).toBe(true);
    }
  });

  test(
    "Review is sent to the server when submitted",
    {
      annotation: {
        type: "issue",
        description:
          "BUG-004: review is never sent to the server, see BUG_REPORTS.md",
      },
    },
    async ({ page }) => {
      // Known defect: the site makes no request, so this test is expected to fail
      test.fail();

      // 1. Open the product page
      await blockThirdParty(page);
      await page.goto(`/product_details/${productOne.id}`);

      // 2. Submit valid data and expect a non-GET request carrying the review
      await page.locator("#review-form #name").fill(review.name);
      await page.locator("#review-form #email").fill(review.email);
      await page.locator("#review-form #review").fill(review.text);

      const reviewRequest = page.waitForRequest(
        (request) =>
          request.method() !== "GET" &&
          decodeURIComponent(
            (request.postData() || "").replace(/\+/g, " "),
          ).includes(review.text),
        { timeout: 5000 },
      );
      await page.locator("#button-review").click();
      await reviewRequest;

      await expect(successAlert(page)).toBeVisible();
    },
  );

  for (const fieldCase of emptyFieldCases) {
    test(`Submission is blocked by native validation: ${fieldCase.title}`, async ({
      page,
    }) => {
      // 1. Open the product page
      await blockThirdParty(page);
      await page.goto(`/product_details/${productOne.id}`);

      // 2. Fill only the fields this case provides and submit
      const fields = {
        name: page.locator("#review-form #name"),
        email: page.locator("#review-form #email"),
        review: page.locator("#review-form #review"),
      };
      for (const [key, value] of Object.entries(fieldCase.values)) {
        if (value) {
          await fields[key].fill(value);
        }
      }
      await page.locator("#button-review").click();

      // Success message stays hidden and the page does not navigate
      expect(await successAlert(page).isVisible()).toBe(false);
      await expect(page).toHaveURL(productUrl);

      // Expected fields are invalid because a value is missing
      for (const key of fieldCase.invalid) {
        expect(
          await fields[key].evaluate((el) => el.validity.valueMissing),
        ).toBe(true);
      }

      // Focus moves to the first invalid field
      await expect(fields[fieldCase.focused]).toBeFocused();

      // Filled fields keep their values
      for (const [key, value] of Object.entries(fieldCase.values)) {
        if (value) {
          await expect(fields[key]).toHaveValue(value);
        }
      }
    });
  }
});
