# Bug Reports

Bug reports written in the format I would use in a real QA role. All of these are genuine findings from manual exploration of [automationexercise.com](https://automationexercise.com) during the build of this test framework.

Included in the portfolio because automation repos rarely show the manual QA craft that sits alongside the automation: observing, isolating, and documenting defects clearly enough for a developer to act on without a follow-up conversation.

| ID      | Summary                                                                              | Severity           |
| ------- | ------------------------------------------------------------------------------------ | ------------------ |
| BUG-001 | Cart quantity field appears editable but does not accept input                       | Medium             |
| BUG-002 | Product can be added to cart with quantity set to 0                                  | Medium             |
| BUG-003 | Negative quantity accepted, producing a zero-quantity, zero-price cart line          | High               |
| BUG-004 | Product review shows a success message but is never sent to the server               | High in production |
| BUG-005 | Invalid product ID still shows the product page and a working review form            | Low                |
| BUG-006 | Review form fields have no labels and the success message disappears after 2 seconds | Low                |
| BUG-007 | Recommended items carousel shows a price instead of a product name                   | Low                |

---

## BUG-001: Quantity field in cart appears editable but does not accept input

**Reported by:** Remi Jacobsson
**Date:** 2026-09-29
**Environment:** Chrome 128 on macOS 14.5, viewport 1440x900
**Build / URL:** https://automationexercise.com (production)

### Summary

On the cart page, the "Quantity" field for each item is rendered as an input element and visually appears editable (cursor changes, field accepts focus), but any attempt to change the value is silently discarded. Users have no way to adjust the quantity of an item already in the cart.

### Severity: Medium

Not a blocker (the user can work around it by removing the item and re-adding it from the product page), but misleading UI costs user trust and increases abandonment risk on checkout. For an e-commerce site, friction in the cart is directly tied to revenue.

### Priority: Medium

Visible on every cart interaction. Should be fixed in the next cart-related release.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/products
2. Click "Add to cart" on any product
3. Click "Continue Shopping" on the confirmation modal
4. Click the "Cart" link in the top navigation
5. In the Quantity column for the added item, click into the quantity field
6. Attempt to change the value (e.g. type "3" or use arrow keys)
7. Click elsewhere on the page or press Tab to blur the field

### Expected Result

The quantity updates to the new value. The line total (price × quantity) recalculates accordingly.

### Actual Result

The field accepts focus and appears editable, but the entered value is discarded on blur. The displayed quantity reverts to its original value. The line total does not update. No error message or feedback is shown to the user.

### Evidence

- Confirmed in Chrome, Firefox, and Safari (WebKit)
- Confirmed with keyboard entry and up/down arrow buttons
- Field has `name="quantity"` and `type="button"` in the DOM, suggesting it is styled as an input but not wired to a change handler
- Screenshot: [no screenshot captured for this report]

### Suggested Fix

Either:

- Wire the quantity field to a change handler that updates the cart state and recalculates the line total, or
- Disable editing on the field and surface the limitation clearly (e.g. "To change quantity, remove and re-add the item"), so users are not misled by an input that does not function.

The first option is the better user experience and matches typical e-commerce conventions.

### Additional Notes

Discovered during exploratory testing while building automated coverage for cart behaviour. The test suite was adapted to assert on the correct line-total calculation when the same item is added multiple times (via the "Add to cart" flow), since that is the only way users can actually increase quantity on this site.

---

## BUG-002: Product can be added to cart with quantity set to 0

**Reported by:** Remi Jacobsson
**Date:** 2026-10-10
**Environment:** Chrome 128 on macOS 14.5, viewport 1440x900
**Build / URL:** https://automationexercise.com/product_details/5 (production)

### Summary

On the product details page, the quantity field accepts a value of 0 and allows the item to be added to the cart. No validation message is shown. The item is silently added with a quantity of 1, meaning invalid input is coerced rather than rejected.

The quantity input declares `min="1"` in the HTML, but this constraint is not enforced before submission.

### Severity: Medium

The user is not blocked, and the coerced quantity of 1 means no incorrect order value reaches checkout. However, silently changing a user's input without feedback is a trust and usability issue: the user believes they added 0 and receives 1. In an e-commerce context, any silent alteration of basket contents risks disputes and abandoned checkouts.

### Priority: Medium

Reproducible on every product page. Should be addressed alongside BUG-003, which shares the same root cause.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/product_details/5
2. Clear the Quantity field and enter `0`
3. Click "Add to cart"
4. On the confirmation modal, click "View Cart"
5. Observe the Quantity and Total columns for the added item

### Expected Result

The application rejects the input, either by preventing submission or by displaying a validation message such as "Quantity must be at least 1". The item is not added to the cart.

### Actual Result

The confirmation modal appears as though the action succeeded. The item is added to the cart with a quantity of 1 and a line total of Rs. 600. No validation message is shown at any point.

### Evidence

- Quantity input in the DOM: `<input type="number" name="quantity" id="quantity" value="1" min="1">`
- The declared `min="1"` constraint is not enforced
- Reproduced in Chrome, Firefox, and WebKit
- Quantity set to 0 on the product details page:

![Quantity set to 0 on the product details page](images/bug-002-quantity-zero-input.jpg)

- Cart after adding, showing the item present with quantity 1:

![Cart showing the item added with quantity 1 and Rs. 600](images/bug-002-quantity-zero-cart.jpg)

### Suggested Fix

Enforce the existing `min="1"` constraint before submission, and surface a clear validation message when the user enters a value below the minimum. Server-side validation should also reject out-of-range quantities, since client-side constraints can be bypassed.

---

## BUG-003: Negative quantity accepted, producing a zero-quantity, zero-price cart line

**Reported by:** Remi Jacobsson
**Date:** 2026-10-10
**Environment:** Chrome 128 on macOS 14.5, viewport 1440x900
**Build / URL:** https://automationexercise.com/product_details/5 (production)

### Summary

The quantity field accepts negative values. Entering `-1` and adding to cart creates a cart line with a quantity of 0 and a price of Rs. 0. Invalid input reaches the cart calculation rather than being rejected at the point of entry.

### Severity: High

Unlike BUG-002, this defect allows invalid data to propagate into the cart's calculation logic, producing a line item with no quantity and no value. In a real e-commerce system this risks order-processing errors, inventory discrepancies, and incorrect order totals. Any route by which a user can manipulate price or quantity through unvalidated input is a commercial and potentially security-relevant concern.

### Priority: High

Should be prioritised above BUG-002. Shares the same root cause (absent quantity validation) but with materially worse consequences.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/product_details/5
2. Clear the Quantity field and enter `-1`
3. Click "Add to cart"
4. On the confirmation modal, click "View Cart"
5. Observe the Quantity and Total columns for the added item

### Expected Result

The application rejects the negative input, either by preventing submission or by displaying a validation message. The item is not added to the cart.

### Actual Result

The item is added to the cart with a quantity of 0 and a line total of Rs. 0. No validation message is shown.

### Evidence

- Quantity input in the DOM: `<input type="number" name="quantity" id="quantity" value="1" min="1">`
- The declared `min="1"` constraint is not enforced for negative values
- Reproduced in Chrome, Firefox, and WebKit
- Quantity set to -1 on the product details page:

![Quantity set to -1 on the product details page](images/bug-003-negative-quantity-input.jpg)

- Cart after adding, showing quantity 0 and a line total of Rs. 0:

![Cart showing the item added with quantity 0 and Rs. 0](images/bug-003-negative-quantity-cart.jpg)

### Suggested Fix

Validate quantity input on both the client and the server. Reject any value below 1 before the add-to-cart request is processed. Server-side validation is essential here, as client-side constraints can be bypassed through developer tools or direct API calls.

### Related

Shares a root cause with BUG-002 (absent quantity validation). Reported separately because each has distinct reproduction steps, distinct expected results, and can be verified independently once fixed.

---

## BUG-004: Product review shows a success message but is never sent to the server

**Reported by:** Remi Jacobsson
**Date:** 2026-12-04
**Environment:** Chrome on macOS
**Build / URL:** https://automationexercise.com/product_details/5 (production)

### Summary

Submitting the "Write Your Review" form on a product details page displays "Thank you for your review." and clears the fields, but no network request is made. The review is not sent anywhere. The user is told their review was submitted when it has been silently discarded.

### Severity: High (in a production context)

On a practice site this is likely intentional. In a real product it would be high severity: the interface actively misleads the user into believing their content was saved, and user-generated reviews are lost with no error and no way to recover them. Confirmation messages that do not reflect a real outcome also undermine trust in every other confirmation the site shows.

### Priority: Medium

Depends on whether reviews are a live feature. If they are meant to work, this is a must-fix. If the form is a placeholder, it should be hidden or clearly marked as unavailable rather than faking success.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/product_details/5
2. Open browser DevTools and select the Network tab
3. Scroll to the "Write Your Review" section
4. Enter a name, a valid email address and some review text
5. Click "Submit"
6. Observe the page and the Network tab

### Expected Result

The review is sent to the server (a request appears in the Network tab), and a success message is shown only once the server confirms the review was saved. If saving fails, an error is shown.

### Actual Result

"Thank you for your review." is displayed and the fields are cleared. No request appears in the Network tab. The success message disappears after roughly two seconds.

### Evidence

- No network request on submit, confirmed manually in the Chrome DevTools Network tab
- The success message is produced by the page's own script, not by a server response
- Initially flagged by the Playwright test planner agent during exploratory analysis of the form, then verified manually

### Suggested Fix

Send the review to a server endpoint and show the success message only after a successful response, with a visible error on failure. If reviews are not a supported feature, remove the form or mark it as unavailable.

### Related observations

During the same session the form also accepted, and showed the success message for:

- A name or review consisting only of spaces
- An email address with no domain ending, such as `user@example`

These are minor while nothing is saved, but would become data-quality defects once the form is connected to a server.

---

## BUG-005: Invalid product ID still shows the product page and a working review form

**Reported by:** Remi Jacobsson
**Date:** 2026-12-05
**Environment:** Chromium (Playwright) on macOS
**Build / URL:** https://automationexercise.com/product_details/99999 (production)

### Summary

Navigating to a product details URL for a product that does not exist renders the normal product details page with an empty product name. The "Write Your Review" form is still displayed and fully usable: submitting it shows "Thank you for your review." for a product that does not exist. No "not found" message is shown.

### Severity: Low

No data is saved (see BUG-004) and there is no impact on the cart or checkout. However, a user following an outdated or mistyped link sees a broken page with no explanation, and once reviews are connected to a server, reviews could be attached to product IDs that do not exist.

### Priority: Low

Should be fixed alongside BUG-004, since the review form will need server-side product validation once it is connected.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/product_details/99999
2. Observe the product information area
3. Scroll to the "Write Your Review" section
4. Enter a name, a valid email address and some review text
5. Click "Submit"

### Expected Result

The application shows a clear "product not found" page (ideally with an HTTP 404 status) or redirects to the products list. The review form is not displayed, so no review can be submitted for a product that does not exist.

### Actual Result

The server returns HTTP status 200, not 404. The page loads with the title "Automation Exercise - Product Details" and an empty product name heading. It shows "Availability: In Stock" and "Condition: New" for a product that does not exist, with a broken product image and empty Category and Brand values. The review form is displayed, and submitting it shows "Thank you for your review."

### Evidence

- Flagged by the Playwright test planner agent during exploratory analysis of the review form on 2026-12-04 (Chromium)
- Verified manually: /product_details/99999 returns HTTP status 200, not 404
- Invalid product page showing "In Stock", "New", a broken image and empty Category and Brand:

![Invalid product ID page returning 200 with In Stock and New shown](images/bug-005-invalid-product-200.png)

### Suggested Fix

Validate the product ID on the server and return a "product not found" page with a 404 status when no product matches. Do not render the review form for an unknown product.

### Related

Shares the review form with BUG-004. Covered by scenario 1.4 in specs/product-review.md, which is marked as a known defect.

---

## BUG-006: Review form fields have no labels and the success message disappears after 2 seconds

**Reported by:** Remi Jacobsson
**Date:** 2026-12-05
**Environment:** Chromium (Playwright) on macOS
**Build / URL:** https://automationexercise.com/product_details/1 (production)

### Summary

Two accessibility issues on the "Write Your Review" form:

1. The Name, Email and Review fields have no `<label>` elements. Their only description is placeholder text ("Your Name", "Email Address", "Add Review Here!"), which disappears as soon as the user starts typing.
2. The "Thank you for your review." message is shown for only about 2 seconds before the page script hides it and clears all three fields.

### Severity: Low (accessibility)

The form remains usable for most users. However, placeholders are not a reliable substitute for labels: support in screen readers varies, and the hint disappears while typing, which affects users with memory or cognitive impairments. A 2-second confirmation can easily be missed by screen magnifier users, slower readers and screen reader users, who may then resubmit or assume the review failed. Relevant WCAG 2.1 criteria: 1.3.1 Info and Relationships, 3.3.2 Labels or Instructions, and 2.2.1 Timing Adjustable.

### Priority: Low

Should be addressed in the next accessibility pass, or alongside BUG-004 if the form is reworked.

### Steps to Reproduce

1. Navigate to https://automationexercise.com/product_details/1
2. Scroll to the "Write Your Review" section and inspect the three fields in DevTools (Elements tab)
3. Click into the Name field and type a character; observe that the placeholder disappears
4. Fill in a name, a valid email address and some review text, then click "Submit"
5. Watch the success message and the fields

### Expected Result

- Each field has a visible `<label>` associated with it (for example `<label for="name">`), so its purpose stays clear while typing and is announced reliably by screen readers.
- The success message stays visible until the user dismisses it or moves on, and is announced to screen readers (for example through a `role="status"` live region).

### Actual Result

- None of the three fields has a `<label>` element; their accessible names come only from the placeholder text.
- The success message is shown for about 2 seconds, then hidden by the page script, and the fields are cleared at the same moment.

### Evidence

- Flagged by the Playwright test planner agent during exploratory analysis of the review form on 2026-12-04 (Chromium)
- Field markup as observed: `input#name` (placeholder "Your Name"), `input#email` (placeholder "Email Address"), `textarea#review` (placeholder "Add Review Here!"), with no associated `<label>` elements
- Verified manually in DevTools: none of the three fields has a `<label>` element or an `aria-label` attribute, only placeholders
- Verified manually: the success message disappears after about 2 seconds (the page script hides `#review-section` and clears the fields 2000 ms after submit)
- Not yet tested with a screen reader
- Review form fields in DevTools, showing placeholders and no labels:

![Review form fields in DevTools with placeholders and no label elements](images/bug-006-no-labels.png)

### Suggested Fix

Add a visible `<label>` for each field, linked by `for` and `id`. Keep the success message visible until the user interacts with the page again, and place it in a `role="status"` (or `aria-live="polite"`) region so assistive technology announces it.

### Related

The 2-second message timing is also noted in the Actual Result of BUG-004.

---

## BUG-007: Recommended items carousel shows a price instead of a product name

**Reported by:** Remi Jacobsson
**Date:** 2026-12-23
**Environment:** Chrome on macOS
**Build / URL:** https://automationexercise.com (production, home page)

### Summary

In the "Recommended items" carousel on the home page, the third product on the first slide displays "Rs. 1000" in place of its name. The price therefore appears twice on the card, and the product name "Sleeveless Dress" is never shown.

### Severity: Low

The product can still be added to the cart, and the image and price are correct. However, a user cannot tell from the card what the product is, which undermines trust in the recommendations and may reduce clicks.

### Priority: Low

Cosmetic, limited to one card in one section of the site.

### Steps to Reproduce

1. Navigate to https://automationexercise.com
2. Scroll to the "Recommended items" section at the bottom of the page
3. Look at the third product on the first slide

### Expected Result

The product name "Sleeveless Dress" is shown beneath the price.

### Actual Result

"Rs. 1000" is shown beneath the price, where the name should be.

### Evidence

- Verified manually in the browser

![Recommended items product 3 showing Rs. 1000 as its name](images/bug-007-recommended-name.png)

- The products list API (`GET /api/productsList`) returns product 3 with the correct name, "Sleeveless Dress". The data is correct, so the defect is in how the carousel displays it
- Initially spotted by Claude Code during exploration for the Recommended items test, then verified manually

### Suggested Fix

Check the carousel template for product 3. It appears to render the price field where the name field should be.
