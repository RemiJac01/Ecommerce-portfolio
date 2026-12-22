# Project instructions

## About me

I am a senior QA engineer building AI-assisted testing skills.
Explain each action in one plain-English sentence before doing it.
If you use a technical term, explain it briefly.
Use UK English. Do not use em-dashes.
Keep summaries to five bullet points or fewer. I will ask for detail if I need it.

## Project

Playwright test framework in JavaScript, testing https://automationexercise.com
baseURL is set in playwright.config.js, so page.goto uses short paths like "/login".

## Conventions for every test

- Import test and expect from ../fixtures/base.js, never directly from @playwright/test (API tests are the exception)
- Use the existing page objects in pages/ (LoginPage, PaymentPage) where they apply. Do not duplicate their locators
- Call blockThirdParty(page) before page.goto
- Shared test data comes from test_data/data.js. Do not hardcode credentials or product IDs
- Locator priority: data-qa, then id, then role with name, then name attribute, then a meaningful class
- Never use presentational classes such as col-_, fa-_, btn-\*
- URL assertions use regex
- Every test must have assertions that prove the behaviour, not just that the page loaded

## Safety

- Never call the deleteAccount API or anything that deletes or changes the shared test account
- Do not commit or push. I review every change before committing
