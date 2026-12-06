# Product Review Form Test Plan

## Application Overview

Test plan for the "Write Your Review" form on the product details page of https://automationexercise.com (for example /product_details/1). The form has Your Name, Email Address and Add Review Here! fields and a Submit button. The page was explored on the live site on 2026-12-04 using Chromium.

Expected results in this plan describe correct behaviour. Where the site does not yet behave correctly, the scenario is marked "Known defect: use test.fail()" so the test documents the defect and starts failing (as a reminder to remove the marker) once the site is fixed. Defects themselves are tracked in BUG_REPORTS.md, not in this plan.

OBSERVED FACTS (basis for every scenario)
- Markup: <form id="review-form"> containing input#name (type=text, required, placeholder "Your Name"), input#email (type=email, required, placeholder "Email Address"), textarea#review (name="review", required, placeholder "Add Review Here!") and button#button-review (type=submit, text "Submit"). There are no data-qa attributes, no <label> elements and no maxlength limits.
- Validation is HTML5 native only (required and type=email). The form does not have novalidate. A failed native check blocks the submit event, shows the browser's own bubble and focuses the first invalid field (name, then email, then review).
- Submission is currently client side only. The page script is: on submit, remove class "hide" from #review-section, then after 2000 ms re-add "hide" and set name, email and review to empty, then return false. No network request is made for the review. The URL does not change.
- Success message: exact text "Thank you for your review." inside #review-section .alert-success. It is hidden before submit (class "hide", display none), appears immediately, and disappears after about 2 seconds. Fields keep their values while the message is showing and are cleared when it disappears. #review-section itself always has zero height (its child is floated), so Playwright treats it as hidden even while the message is on screen. Never assert visibility on #review-section: toBeVisible always fails and toBeHidden always passes.
- The page also contains a second form (the footer subscription form), so every locator must be scoped to #review-form.
- The "Write Your Review" tab (a[href="#reviews"], text shown as "WRITE YOUR REVIEW" by CSS) is the only tab and is active by default.

TEST DATA AND PAGE OBJECT NOTES
- test_data/data.js currently exports testUser, productOne ({ id: "1", expectedCartTotal }) and testCard. Use productOne.id for the main product. Do not use testUser (the shared account must not be used or changed here).
- Suggested additions to test_data/data.js: (a) productTwo = { id: "2" } and productThree = { id: "43" } (or an array of product ids), noting that product 1 is "Blue Top", product 5 is "Winter Top" and product 43 is "Graphic Design Men T Shirt - Blue"; (b) reviewData = { name: "Test Reviewer", email: "reviewer@example.com", review: "Great product, would buy again." }; (c) invalidEmails = ["userexample.com", "user@", "@example.com", "us er@example.com", "user@example..com"]; (d) specialCharData = { name: "O'Brien & <Co>", email: "a+b@example.com", review: "100% !@#$%^&*()" }; (e) scriptData = { name: "<img src=x onerror=window.__xss=1>", review: "<script>window.__xss=2</script><b>bold</b>" }; (f) successMessage = "Thank you for your review."; (g) invalidProductId = "99999".
- pages/ currently has only LoginPage and PaymentPage. A new pages/ProductDetailsPage.js is appropriate, with: goto(id), nameField, emailField, reviewField, submitButton, successMessage and a fillAndSubmit(name, email, review) helper, plus a viewProduct helper if the products list route is tested.

RECOMMENDED LOCATORS (priority: data-qa, id, role with name, name attribute, meaningful class). No data-qa exists on this form.
- Name field: page.locator("#review-form #name") (id). Alternative: getByRole("textbox", { name: "Your Name" }).
- Email field: page.locator("#review-form #email") (id). Alternative: getByRole("textbox", { name: "Email Address" }).
- Review field: page.locator("#review-form #review") (id). Alternatives: getByRole("textbox", { name: "Add Review Here!" }) or the name attribute [name="review"].
- Submit button: page.locator("#button-review") (id). Alternative: getByRole("button", { name: "Submit" }) scoped to the form. Do not use the btn btn-default class (presentational).
- Success message: page.locator("#review-section").getByText("Thank you for your review.", { exact: true }) for both visibility and text (id, then text). Do not assert visibility on #review-section alone (zero height, see above). The meaningful class .alert-success is acceptable only as a last resort.
- Tab link: getByRole("link", { name: "Write Your Review" }).
- Products list View Product links: getByRole("link", { name: "View Product" }) (34 on /products) or locate by href /product_details/<id>.

GENERAL NOTES FOR TEST AUTHORS
- Import test and expect from ../fixtures/base.js. Call blockThirdParty(page) before page.goto. Use short paths such as "/product_details/1". URL assertions use regex, for example /\/product_details\/1$/.
- Do not assert the exact wording of native browser validation bubbles (they differ by browser and locale). Assert on the field validity state instead, for example page.locator(...).evaluate((el) => el.validity.valueMissing) is true, or el.validity.typeMismatch is true, and also assert that the success message stays hidden.
- Timing: the success message lasts about 2 seconds and fields clear at the same moment. Assert message visibility and field values straight after clicking Submit. If a value check is flaky, use page.clock to control the timer instead of adding fixed waits.
- Scenarios are independent. Each starts from a fresh page load with empty fields and the message hidden.
- Only made-up names and example.com email addresses are used. Never log in with, modify or delete the shared test account.

## Test Scenarios

### 1. Form presentation and navigation

**Seed:** `tests/seed.spec.ts`

#### 1.1 Review form fields, placeholders and button are visible with correct attributes

**Priority:** High. If any field or the button is missing, no user can leave a review.

**File:** `tests/product-review/form-presentation.spec.js`

**Steps:**
  1. Call blockThirdParty(page), then go to /product_details/ using productOne.id from test_data/data.js.
    - expect: URL matches /\/product_details\/1$/.
    - expect: A heading for the product (Blue Top) is visible.
  2. Locate the review form (#review-form) and its fields.
    - expect: The "Write Your Review" tab link is visible.
    - expect: #review-form is visible.
    - expect: Name field is visible, type text, placeholder "Your Name", required.
    - expect: Email field is visible, type email, placeholder "Email Address", required.
    - expect: Review textarea is visible, placeholder "Add Review Here!", required.
    - expect: Submit button is visible, enabled and has the text "Submit".
    - expect: All three fields are empty.

#### 1.2 Success message is hidden before any submission

**Priority:** Low. A stray message before submitting would confuse users but would not stop them leaving a review.

**File:** `tests/product-review/form-presentation.spec.js`

**Steps:**
  1. Open /product_details/ for productOne.id and do not interact with the form.
    - expect: The success message text inside #review-section is hidden (the section has class "hide").
    - expect: The text "Thank you for your review." is not visible.

#### 1.3 Reach the review form from the products list via View Product

**Priority:** Medium. This is the main route users take to a product page, so a broken link hides the form from most users.

**File:** `tests/product-review/form-navigation.spec.js`

**Steps:**
  1. Go to /products and click the View Product link whose href is /product_details/ plus productOne.id.
    - expect: URL matches /\/product_details\/1$/.
    - expect: Product heading "Blue Top" is visible.
    - expect: The review form with all three fields and the Submit button is visible and empty.
  2. Fill valid data (reviewData) and click Submit.
    - expect: "Thank you for your review." is visible.

#### 1.4 Invalid product ID shows a not found message instead of the review form

**Priority:** Low. Users rarely land on an invalid product ID, and a review for a missing product has little impact.

**Known defect:** use test.fail(). Tracked as BUG-005 in BUG_REPORTS.md.

**File:** `tests/product-review/form-navigation.spec.js`

**Steps:**
  1. Go to /product_details/ plus invalidProductId (99999).
    - expect: A clear "product not found" message is shown, or the user is redirected to the products list (URL matches /\/products$/).
    - expect: No empty product heading is shown.
  2. Check whether a review can be submitted for the product that does not exist.
    - expect: The review form and Submit button are not displayed, so no review can be submitted.

### 2. Positive scenarios

**Seed:** `tests/seed.spec.ts`

#### 2.1 Valid submission shows the exact success message

**Priority:** High. This is the core path; if it fails, no user can submit a review.

**File:** `tests/product-review/submit-valid.spec.js`

**Steps:**
  1. Open /product_details/ for productOne.id.
    - expect: Message is hidden.
  2. Fill name, email and review from reviewData (Test Reviewer, reviewer@example.com, Great product, would buy again.) and click Submit.
    - expect: The success message text inside #review-section becomes visible immediately.
    - expect: It contains exactly the text "Thank you for your review.".
    - expect: URL still matches /\/product_details\/1$/ (no navigation or reload).
    - expect: No native validation bubble blocks the submit (all three fields have validity.valid true).

#### 2.2 Behaviour after success: message disappears after about 2 seconds and fields are cleared

**Priority:** Medium. Users who miss the brief confirmation may resubmit or think the review failed.

**File:** `tests/product-review/submit-after-success.spec.js`

**Steps:**
  1. Submit valid reviewData as in 2.1.
    - expect: Message is visible.
    - expect: Immediately after the click the three fields still hold the submitted values.
  2. Wait for the message to disappear (use expect(...).toBeHidden() with auto-wait, or page.clock to fast-forward 2000 ms).
    - expect: The success message text becomes hidden after about 2 seconds (visible at 1.5 s, hidden at 2.0 s during exploration).
    - expect: Name, email and review fields are all empty.
    - expect: The page URL is unchanged.

#### 2.3 Review is sent to the server when submitted

**Priority:** High. Users are told their review was received, so a review that is never sent is silently lost.

**Known defect:** use test.fail(). Tracked as BUG-004 in BUG_REPORTS.md.

**File:** `tests/product-review/submit-network-request.spec.js`

**Steps:**
  1. Record requests with page.on("request") (or waitForRequest), then open /product_details/ for productOne.id.
    - expect: Page load requests are recorded and then cleared as a baseline.
  2. Submit valid reviewData.
    - expect: A request (for example a POST) is sent that carries the submitted name, email and review.
    - expect: The success message is shown only after the server responds successfully.
    - expect: If the request fails, an error message is shown instead of the success message.

#### 2.4 Submit a review on more than one product

**Priority:** Medium. The form must work across the catalogue, not just on one product page.

**File:** `tests/product-review/submit-multiple-products.spec.js`

**Steps:**
  1. For each product ID in the shared data (productOne.id, productTwo.id, productThree.id) go to /product_details/<id>.
    - expect: Review form is visible and empty on every product page.
    - expect: URL matches /\/product_details\/<id>$/ for each.
  2. On each product fill reviewData and click Submit.
    - expect: "Thank you for your review." is visible on every product page.
    - expect: Message is hidden on the next product page load (each page starts fresh).

#### 2.5 Submit a second review on the same page after the first completes

**Priority:** Low. Leaving two reviews in one visit is uncommon.

**File:** `tests/product-review/submit-resubmit.spec.js`

**Steps:**
  1. Submit valid reviewData and wait for the message to be hidden and the fields to be empty.
    - expect: Message hidden, fields empty.
  2. Fill different valid data (for example review text "Second review") and click Submit again.
    - expect: The success message appears again.
    - expect: It disappears again after about 2 seconds and the fields are cleared again.
    - expect: Note: in one exploratory run a resubmit check made 200 ms after the click did not see the message. This was not reproduced in later runs, so use web-first assertions (toBeVisible auto-waits) and not instant isVisible() checks.

#### 2.6 Submit using the Enter key from an input field

**Priority:** Medium. Keyboard users, including many assistive technology users, rely on Enter to submit.

**File:** `tests/product-review/submit-keyboard.spec.js`

**Steps:**
  1. Fill valid reviewData, then press Enter while focus is in the Email field.
    - expect: Success message is visible (Enter in a single-line input submits the form).
  2. After the message clears, fill valid data again and press Enter in the Name field.
    - expect: Success message is visible again.
  3. Fill valid data, click into the Review textarea and press Enter.
    - expect: Enter adds a new line in the textarea and does not submit (message stays hidden). Not yet verified live, confirm when writing the test.

#### 2.7 Special characters and unicode are accepted

**Priority:** Medium. Real names with apostrophes and accents are common, and rejecting them blocks genuine users.

**File:** `tests/product-review/submit-special-chars.spec.js`

**Steps:**
  1. Fill name "O'Brien & <Co>", email a+b@example.com and review "100% !@#$%^&*()" (specialCharData), then click Submit.
    - expect: Success message is visible.
    - expect: No validation error on any field.
  2. Repeat with unicode data, for example name "Zoë 李雷" and review "Très bien".
    - expect: Success message is visible.

#### 2.8 HTML and script-like text is not rendered or executed

**Priority:** High. Script injection through user content is a security risk for every visitor if reviews are ever displayed.

**File:** `tests/product-review/submit-xss.spec.js`

**Steps:**
  1. Fill name "<img src=x onerror=window.__xss=1>", a valid email and review "<script>window.__xss=2</script><b>bold</b>" (scriptData). Click Submit.
    - expect: Success message is visible with exactly the text "Thank you for your review.".
    - expect: window.__xss is still undefined (no script ran).
    - expect: There is no <img> element or <b> element inside #review-section that came from the input.
    - expect: No JavaScript dialog appeared. Note: nothing is echoed back to the page, so this is expected to pass trivially. Re-run if reviews ever become displayed.

#### 2.9 Very long input is accepted without breaking the layout

**Priority:** Low. Very long input is rare and only affects the user who enters it.

**File:** `tests/product-review/submit-long-input.spec.js`

**Steps:**
  1. Fill name with 10,000 characters of "A", review with 10,000 characters of "A" and a valid email (local part of 60 characters at example.com), then click Submit.
    - expect: Success message is visible.
    - expect: Fields held all 10,000 characters before the click (no maxlength truncation).
    - expect: document.documentElement.scrollWidth equals the viewport width (no horizontal overflow).
    - expect: After about 2 seconds the fields are cleared.

### 3. Negative and edge scenarios

**Seed:** `tests/seed.spec.ts`

#### 3.1 All fields empty is blocked by native validation

**Priority:** High. Empty submissions must never be accepted as reviews.

**File:** `tests/product-review/validation-required.spec.js`

**Steps:**
  1. Open /product_details/ for productOne.id and click Submit with all fields empty.
    - expect: Success message stays hidden.
    - expect: Name, email and review each have validity.valueMissing true.
    - expect: Focus moves to the Name field (the first invalid field).
    - expect: URL still matches /\/product_details\/1$/ and no request is sent.

#### 3.2 Name left empty is blocked

**Priority:** High. A review with no author name cannot be attributed or displayed properly.

**File:** `tests/product-review/validation-required.spec.js`

**Steps:**
  1. Leave name empty, fill a valid email and review, then click Submit.
    - expect: Success message stays hidden.
    - expect: Name field validity.valueMissing is true and it has focus.
    - expect: Email and review fields keep their values and are valid.

#### 3.3 Email left empty is blocked

**Priority:** High. Without an email the reviewer cannot be contacted or verified.

**File:** `tests/product-review/validation-required.spec.js`

**Steps:**
  1. Fill name and review, leave email empty, then click Submit.
    - expect: Success message stays hidden.
    - expect: Email field validity.valueMissing is true and it has focus.
    - expect: Name and review keep their values.

#### 3.4 Review left empty is blocked

**Priority:** High. A review with no text has no value and should never be accepted.

**File:** `tests/product-review/validation-required.spec.js`

**Steps:**
  1. Fill name and a valid email, leave the review empty, then click Submit.
    - expect: Success message stays hidden.
    - expect: Review textarea validity.valueMissing is true and it has focus.
    - expect: Name and email keep their values.

#### 3.5 Invalid email formats are blocked (data-driven)

**Priority:** Medium. Badly formed emails lead to unusable contact data, but the browser already catches most cases.

**File:** `tests/product-review/validation-email.spec.js`

**Steps:**
  1. For each value in invalidEmails (userexample.com, user@, @example.com, "us er@example.com", user@example..com) fill a valid name and review, enter the email and click Submit. Reload the page between values.
    - expect: Success message stays hidden for every value.
    - expect: Email field validity.typeMismatch (or badInput) is true and the field has focus.
    - expect: Observed Chromium messages for reference only: missing @ gives "Please include an '@' in the email address..."; "user@" gives "Please enter a part following '@'..."; "@example.com" gives "Please enter a part followed by '@'..."; space gives "A part followed by '@' should not contain the symbol ' '."; double dot gives "'.' is used at a wrong position...". Do not assert these strings.
    - expect: Name and review keep their values.

#### 3.6 Whitespace-only name, review or both are rejected

**Priority:** Medium. Blank reviews would pollute product pages once reviews are stored.

**Known defect:** use test.fail(). Tracked under BUG-004 (related observations) in BUG_REPORTS.md.

**File:** `tests/product-review/validation-whitespace.spec.js`

**Steps:**
  1. Fill name with three spaces, a valid email and a valid review, then click Submit.
    - expect: The submission is rejected: the success message stays hidden and the Name field is flagged as invalid (treated the same as empty).
  2. Repeat with a valid name and review made of three spaces.
    - expect: The submission is rejected: the success message stays hidden and the Review field is flagged as invalid.
  3. Repeat with both name and review as spaces.
    - expect: The submission is rejected: the success message stays hidden and focus moves to the Name field as the first invalid field.

#### 3.7 Double-clicking Submit shows one message and clears normally

**Priority:** Medium. Double clicks are common and must not create duplicate submissions.

**File:** `tests/product-review/submit-double-click.spec.js`

**Steps:**
  1. Fill valid reviewData and double-click the Submit button.
    - expect: Exactly one success message text exists inside #review-section and it is visible.
    - expect: No duplicate messages, no page reload and URL still matches /\/product_details\/1$/.
    - expect: The message is visible for about 2 seconds after the double click, then hidden and all fields are cleared (hidden between 1.7 s and 2.1 s during exploration).
    - expect: Page remains usable: a new valid submission afterwards shows the message again.

#### 3.8 Submitting again while the message is still showing does not extend it

**Priority:** Low. Resubmitting within 2 seconds is rare and has no lasting effect.

**File:** `tests/product-review/submit-rapid-resubmit.spec.js`

**Steps:**
  1. Submit valid data, wait about 1.5 seconds, then click Submit again (use force if needed, the button is still enabled).
    - expect: Message is visible at the time of the second click.
    - expect: The message is hidden about 2 seconds after the first click and the fields are cleared. The second click does not extend the display.
    - expect: No errors appear in the page and a later submission still works.

#### 3.9 Email without a top-level domain is rejected

**Priority:** Low. Emails missing a domain ending are uncommon typos and only affect contact data quality.

**Known defect:** use test.fail(). Tracked under BUG-004 (related observations) in BUG_REPORTS.md.

**File:** `tests/product-review/validation-email.spec.js`

**Steps:**
  1. Fill a valid name and review, enter email "user@example" and click Submit.
    - expect: The submission is rejected: the success message stays hidden.
    - expect: The Email field is flagged as invalid and has focus.
    - expect: Name and review keep their values.
