# AI-Assisted Testing Reference

A companion to the Playwright reference guide. That guide covers writing tests. This one covers the AI tooling around them: what each tool is, how it was set up, what was learned using it, and where it helps or doesn't.

Built phase by phase, following the learning plan in `MCP_AI_LEARNING_PLAN.md`.

---

## Table of Contents

**Phase 1: Playwright MCP and Claude Code**

- [The pieces and how they fit](#the-pieces-and-how-they-fit)
- [Setup](#setup)
- [Permission modes](#permission-modes)
- [Reading what the agent is doing](#reading-what-the-agent-is-doing)
- [Phase 1 experiment: round 1 vs round 2](#phase-1-experiment-round-1-vs-round-2)
- [CLAUDE.md: standing instructions](#claudemd-standing-instructions)
- [Experimenting safely on a branch](#experimenting-safely-on-a-branch)
- [Phase 1 findings](#phase-1-findings)

**Phase 2: Playwright test agents**

- [The three agents](#the-three-agents)
- [Setup and the seed test](#setup-and-the-seed-test)
- [The planner: reviewing an AI test plan](#the-planner-reviewing-an-ai-test-plan)
- [The generator: a fake negative check](#the-generator-a-fake-negative-check)
- [The healer](#the-healer)
- [Phase 2 findings](#phase-2-findings)

**Phase 3: Claude Code as an agentic workflow**

- [The task and the workflow](#the-task-and-the-workflow)
- [Reviewing the plan](#reviewing-the-plan)
- [What happened during the build](#what-happened-during-the-build)
- [The bug it found](#the-bug-it-found)
- [Handling the permission prompts](#handling-the-permission-prompts)
- [Phase 3 findings](#phase-3-findings)

**Phase 4: Self-healing and maintenance**

- [The hard case: a real site bug](#the-hard-case-a-real-site-bug)
- [What the healer did](#what-the-healer-did)
- [The catch: it had help](#the-catch-it-had-help)
- [Reading an AI change to a test](#reading-an-ai-change-to-a-test)
- [Phase 4 findings](#phase-4-findings)

**Earlier material (moved from the Playwright reference guide)**

- [Codegen: the recorder, and its limits](#codegen-the-recorder-and-its-limits)
- [Using AI with Playwright (the five uses)](#using-ai-with-playwright-the-five-uses)
- [AI testing terms (for interview awareness)](#ai-testing-terms-for-interview-awareness)

---

## The pieces and how they fit

| Piece                            | What it is                                                                                                       | Analogy                                                   |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Claude Code**                  | An AI assistant that runs in the terminal or as a VS Code panel, and can read and edit the files in your project | An assistant sitting at your desk who can read your files |
| **MCP (Model Context Protocol)** | The standard way AI tools plug into other tools                                                                  | The plug socket                                           |
| **Playwright MCP server**        | A plug-in that gives Claude Code a real browser it can drive                                                     | Handing the assistant a browser and a mouse               |

Without MCP, the AI guesses what a page looks like from your description. With it, the AI opens the page and reads its real structure before writing locators.

---

## Setup

Done once, on a Mac.

1. **Install Claude Code**

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

2. **Fix PATH if `claude` is not found.** PATH is the list of folders the terminal searches when you type a command. The installer put Claude Code in `~/.local/bin`, which wasn't on that list.

```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
```

`~/.zshrc` is the settings file the terminal reads every time it opens. This adds one line to it, then reloads it.

3. **Add the Playwright MCP server at user scope**

```bash
claude mcp add playwright --scope user -- npx @playwright/mcp@latest
```

4. **Verify from inside the project folder**

```bash
claude mcp list
```

**The scope gotcha.** Without `--scope user`, the server is added at _local_ scope, tied to whichever folder you were in. Adding it from the home folder meant it was invisible inside the project. **Scope** is where a setting applies: local means one folder, user means everywhere for your account. Same idea as a `const` inside a test only existing inside that test.

5. **VS Code extension.** Install "Claude Code" by Anthropic from the Extensions sidebar (`Cmd+Shift+X`). It gives a chat panel beside your files and shows file changes as diffs. Much easier to follow than the terminal.

---

## Permission modes

How much Claude Code is allowed to do without asking.

| Mode                   | Behaviour                                                                             | When to use                                        |
| ---------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Auto** (the default) | Approves actions it judges low-risk itself                                            | Once you trust the workflow on a task              |
| **Manual / default**   | Asks before every action                                                              | While learning. You see each step                  |
| **Plan**               | Investigates and writes a plain-English plan first, touches nothing until you approve | Any non-trivial task. Understand first, act second |

Switch with `Shift+Tab` in the terminal, or the mode selector in the VS Code panel.

**Lesson from Phase 1:** in auto or with fast approvals, it is easy to become a rubber stamp, pressing yes to actions you don't understand. Manual mode plus reading each step before approving is the fix.

---

## Reading what the agent is doing

### Tool names

MCP tools are named `mcp__<server>__<action>`. The last part tells you the action.

| Tool                      | What it does                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| `browser_navigate`        | Opens a URL                                                                                             |
| `browser_snapshot`        | Reads the page structure as text: roles, names, fields. Like you inspecting the HTML. **Not** a picture |
| `browser_click`           | Clicks an element                                                                                       |
| `browser_type`            | Types into a field                                                                                      |
| `browser_take_screenshot` | Takes an actual picture                                                                                 |

Each approval is one action, the same as one line of a Playwright test.

### IN and OUT

On a tool call, **IN** is what Claude sent to the tool (a URL, which element to click). **OUT** is what came back (the page structure it read). Like a function call: arguments in, result out.

Added and removed lines are shown separately, as a coloured diff, when it writes a file.

### Judging a shell command before approving

Look for words that **change** things: `rm`, `git commit`, `git push`, `git reset`, `git checkout`, or `>` writing to a file. If none appear, the command only reads.

Example from Phase 1, safe to approve:

```bash
grep -n -i -A3 "logged" .playwright-mcp/page-....yml | head; git check-ignore -v .playwright-mcp; git diff .gitignore
```

Three read-only commands chained with `;`: search a saved snapshot for "logged", check the junk folder is ignored, show the `.gitignore` change.

### The `.playwright-mcp` folder

When MCP drives the browser, it saves scratch files (snapshots, logs) into `.playwright-mcp/` in the project root. It was added to `.gitignore` so it never reaches GitHub. The tests created with MCP were one-offs; this folder comes back every time MCP is used, so the `.gitignore` line is permanent.

---

## Phase 1 experiment: round 1 vs round 2

Same task twice: write a successful-login test for automationexercise.com using the MCP browser.

### Round 1: minimal prompt

```
Use the Playwright MCP browser to visit https://automationexercise.com/login and write a Playwright test for a successful login. Save it as tests/mcp-login.spec.js
```

| Observation                                                                        | Verdict                                                              |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Read the repo first and reused `blockThirdParty` and `testUser` without being told | Good                                                                 |
| Bypassed the `LoginPage` page object and duplicated its locators in the test       | Bad. Two copies of the login locators to maintain                    |
| Imported from `@playwright/test` instead of `../fixtures/base.js`                  | Minor. Broke the suite convention                                    |
| Asserted "Logged in as PWTest" and a visible Logout link                           | Better than my original test, which checked home-page marketing text |
| Logged into the live site with the real test account to record locators            | Fine here. In a real job, discuss with the team first                |
| Hit the consent popup in its exploration browser                                   | The MCP browser isn't protected by `blockThirdParty`                 |
| Ran the test itself and left scratch files behind                                  | Moves fast. Easy to lose track                                       |

### Round 2: conventions in the prompt

```
... Follow this project's conventions: import test and expect from ../fixtures/base.js, use the existing LoginPage page object in pages/LoginPage.js for the login steps, call blockThirdParty before navigating, use testUser from test_data/data.js, and use a regex for any URL assertion. Save it as tests/mcp-login-v2.spec.js. Do not run the test, I will review it first.
```

Result: followed every convention, kept the stronger assertions, and wrote:

```javascript
await expect(page).toHaveURL(/automationexercise\.com\/$/);
```

`$` means the URL must **end** there, so it passes on the home page and fails on `/products`. Without it, any page containing the domain would pass.

### What happened to the output

- The AI's stronger assertions and the `$` regex were adopted into my own `Login` test in `login.spec.js`
- Both MCP test files were deleted. They had done their job, and keeping them would have run the same login three times per engine

The useful result was an idea, not a file.

---

## CLAUDE.md: standing instructions

A plain text file in the project root that Claude Code reads automatically **at the start of every session**. Whatever it contains becomes standing instructions.

It holds: how I want things explained, the project's conventions (fixtures import, page objects, `blockThirdParty`, centralised data, locator priority, regex URLs, real assertions) and safety rules (never touch the shared test account, never commit or push).

**Verify it, don't assume it.** Start a new session, then ask:

```
Without reading any test files, tell me the conventions you should follow when writing tests in this project.
```

"Without reading any test files" forces the answer to come from `CLAUDE.md` alone. It must be a **new** session, because the file is only read when a session starts.

**Why it beats repeating conventions in every prompt:**

1. You can't forget one
2. Every session, and anyone else using Claude in the repo, gets the same rules
3. One place to change when a convention changes

**Interview line:** "I put the project's conventions in a CLAUDE.md so the AI follows them by default, rather than relying on each prompt."

---

## Experimenting safely on a branch

All AI experiments run on a separate git branch so `main` stays untouched.

| Command                                | What it does                          |
| -------------------------------------- | ------------------------------------- |
| `git checkout -b mcp-experiment`       | Create a branch and switch to it      |
| `git add .` then `git commit -m "..."` | Save the work on the branch           |
| `git checkout main`                    | Switch back                           |
| `git merge mcp-experiment`             | Copy the branch's commits into `main` |
| `git push`                             | Send to GitHub                        |
| `git branch -d mcp-experiment`         | Delete the branch once merged         |

Delete anything you don't want **before** committing on the branch, and only what you keep reaches `main`.

**Interview line:** "I experimented on a feature branch and merged back once I'd reviewed the changes."

---

## Phase 1 findings

1. **Output quality depends on what the AI is told.** Left to itself it read the repo and still skipped the page object. Told the conventions, it followed every one. That is the case for `CLAUDE.md`
2. **It can improve on your work.** Its assertions were stronger than mine, and I adopted them
3. **The real risk is the reviewer, not the AI.** The workflow makes it easy to approve steps you don't understand. Manual mode, reading each step, and never committing unreviewed output are the defences
4. **It hits the same real-world mess you do.** The consent popup blocked its exploration browser, the problem `blockThirdParty` solved months ago
5. **Cost.** Playwright MCP streams page snapshots into context, which is token-heavy. Worth watching the usage bar during MCP work

**The balanced position:** neither "AI is amazing" nor "AI is useless". It is fast, reads context well, ignores conventions unless told, and produces output that needs the same review as a junior colleague's.

---

## The three agents

Built into Playwright itself, not a separate tool. They split test writing into stages.

| Agent         | What it does                                             | Output                      |
| ------------- | -------------------------------------------------------- | --------------------------- |
| **Planner**   | Explores the app and writes a test plan in plain English | A markdown file in `specs/` |
| **Generator** | Turns the plan into Playwright test code                 | Spec files in `tests/`      |
| **Healer**    | Investigates a failing test and proposes a fix           | An edited test              |

The difference from Phase 1: the plan comes **before** any code. Reviewing a test plan is a senior QA skill, so this is where experience matters most.

---

## Setup and the seed test

```bash
npx playwright init-agents --loop=claude --project=chromium
```

- `--loop=claude` makes them Claude Code agents. Check the current options with `npx playwright init-agents --help`
- `--project=chromium` builds the seed against one engine only

It creates:

| File                 | Purpose                                                   |
| -------------------- | --------------------------------------------------------- |
| `.claude/agents/`    | Three instruction files, one per agent                    |
| `.mcp.json`          | A project-scope MCP config for the Playwright test server |
| `specs/`             | Where plans are saved                                     |
| `tests/seed.spec.ts` | The starting test every agent runs first                  |

**Start a new Claude session afterwards.** The agents are only picked up when a session starts.

**The seed must match the framework.** It came blank. Rewritten to use the fixtures import, call `blockThirdParty`, and open the page under test, so the agents never fight the consent popup:

```typescript
import { test, expect } from "../fixtures/base.js";
import { blockThirdParty } from "../utils/blockThirdParty.js";

test.describe("Test group", () => {
  test("seed", async ({ page }) => {
    await blockThirdParty(page);
    await page.goto("/product_details/5");
  });
});
```

It stays `.ts` and keeps the `seed` name, because the agents look for it. It runs in CI and passes.

---

## The planner: reviewing an AI test plan

Target: the "Write Your Review" form on the product details page, never automated before.

**What it did well:**

- Wrote 22 scenarios with locators, test data and conventions taken from `CLAUDE.md` without being asked
- **Found a real defect:** the form shows "Thank you for your review." but sends nothing to the server. Verified manually in the DevTools Network tab, then raised as BUG-004
- Its findings also led to BUG-005 (an invalid product ID returns 200 and shows "In Stock") and BUG-006 (no field labels, message disappears after 2 seconds). Both verified manually before being treated as final

**The big flaw:** its expected results described what the site does **now**, bugs included. Automated as written, those tests pass because the bug exists, and fail the day someone fixes it.

**Review feedback given:**

1. Expected results describe correct behaviour, not current behaviour
2. Defects go in `BUG_REPORTS.md`, not the plan
3. Known defects get `test.fail()`, and every one must point to a bug report
4. Every scenario gets a priority with a one-line reason

**The cut:** 22 scenarios became one spec file:

| Kept                                                        | Why                                |
| ----------------------------------------------------------- | ---------------------------------- |
| Form fields and button render correctly                     | Without them no review is possible |
| Valid submission shows the success message                  | The core path                      |
| Review is sent to the server, `test.fail()` against BUG-004 | Keeps the known bug visible        |
| Empty fields blocked, one data-driven test over four cases  | Same shape as `invalidLogins`      |

Dropped: the script-injection scenario, because nothing is ever written back to the page. Test the risk that exists, not a hypothetical one. No page object (one spec file, YAGNI) and no new shared test data (only used locally).

**Note:** the planner's summary said 10 High scenarios. Listing them showed 8. An AI summary is a claim, not a fact.

---

## The generator: a fake negative check

The generator wrote the tests and noticed `#review-section` always has zero height, so Playwright treats it as hidden. Its "message stays hidden" checks could never fail. It fixed them to check the message text instead.

**Proving the fix, rather than trusting it.** One empty-field case was temporarily given full valid data, so the form should submit and the check should fail. It still passed.

**Why:** `toBeHidden()` retries for up to 5 seconds. The site hides the message by itself after 2 seconds. So the check waited until that happened, then passed.

**The fix:** check once, straight after the click, without retrying:

```javascript
// Check once, without retrying: the site hides the message after 2 seconds,
// so a retrying toBeHidden() would pass even after a successful submit
expect(await successAlert(page).isVisible()).toBe(false);
```

Mutated again: it failed, expected `false`, received `true`. Reverted: all green.

**Lessons:**

- If you can't make a test fail, it isn't testing anything
- Auto-waiting assertions can pass a negative check when the page changes on its own
- The AI caught one fake check. Only deliberately breaking the test found the second

**Interview line:** "An auto-waiting assertion can pass on a negative check if the page changes on its own. I proved ours could fail, found it couldn't, and fixed it."

---

## The healer

**Experiment:** on a branch, the Submit button locator in one test was changed from `#button-review` to `#button-submit`, simulating a broken locator.

**Result:** the healer diagnosed the failure and proposed a two-line diff restoring `#button-review`. Correct, approved, test green.

**The caveat:** this was the easy case. The **test** was broken and the page was fine. If the **page** has a real bug, a healer can change the test to match the broken page and hide the bug. Every healer fix needs a human to ask: did the test break, or did the site?

---

## Phase 2 findings

1. **The agents read context well.** Conventions from `CLAUDE.md` appeared in the plan unprompted
2. **The planner finds real bugs,** but writes them into the plan as expected behaviour. Plans need a QA review before any code is written
3. **AI summaries can be wrong about their own work.** The scenario count was off until it was forced to list them
4. **Tests must be proven able to fail.** A fake negative check survived both the generator's run and its own fix
5. **The healer is only as safe as the question behind it:** test broken, or site broken?
6. **Volume is the real cost.** The agents produce more than one person can comfortably review. `CLAUDE.md` now asks for summaries of five bullet points or fewer
7. **Approval prompts are a poor place to review code.** Approve on a branch, review in the editor

---

## The task and the workflow

Phase 3 used Claude Code on its own, without the test agents, to take one task from start to finish: plan it, write it, run it, fix it.

**Task:** add a product from the "Recommended items" carousel on the home page to the cart, and check the cart shows the right name, price and quantity. Never automated before.

**The workflow:**

1. Work on a branch (`agentic-experiment`)
2. Start in **plan mode**, so it investigates and writes a plan before touching any file
3. Review the plan and send back changes
4. Approve, then let it write the spec, run it on all three engines and fix its own failures
5. Review the finished spec in the editor, prove it can fail, then merge

---

## Reviewing the plan

The plan was sound. Three changes were sent back before any code was written:

| Change                                                                     | Why                                                                                            |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Keep the product data local to the spec                                    | Only this spec uses it. Centralise only shared, derived or cryptic data                        |
| Use product 2, which sits on the first carousel slide, and avoid product 3 | Product 3's card shows the wrong name (BUG-007), so a test on it would fail for a known reason |
| Drop its "step 0", changing permission settings                            | Permissions are my decision, not the agent's                                                   |

Plan mode is the cheapest place to correct an AI. A change to the plan costs one message; the same change after the code is written costs a rewrite and another review.

---

## What happened during the build

**It fixed its own first failure.** The first run failed because the card locator looked for the carousel _inside_ each card, the wrong way round. It read the error, corrected the locator and reran.

**It was honest about a flake.** One WebKit run failed because the "Added!" pop-up never appeared. It could not reproduce this in six more runs. Rather than call it fixed, it said it couldn't be sure, and added a check that the add-to-cart request succeeds:

```javascript
// Start listening before the click, or the response can arrive before we listen
const addToCartResponse = page.waitForResponse((response) =>
  response.url().includes(`/add_to_cart/${recommendedProduct.id}`),
);
await addButton.click();
expect((await addToCartResponse).ok()).toBe(true);
```

If it fails again, the report now says whether the server or the pop-up was at fault. Passing six more times is "not reproduced", not "fixed". The term is an **intermittent** (or flaky) failure.

**Proving it can fail.** The expected price was temporarily changed to `Rs. 401`. It failed: expected `Rs. 401`, received `Rs. 400`. Reverted: all green.

**Review notes on the finished spec:**

- Locators follow the priority order: ids, `data-product-id`, role plus name
- The card is **scoped** to `#recommended-item-carousel`, because the same `data-product-id` also appears in the Features grid. Without it, a strict mode violation
- `p` and `h2` inside the card select by tag alone. Accepted because the card has no better hooks, but they would break if the card gained another paragraph
- The comment explaining why product 3 is avoided references BUG-007

---

## The bug it found

While exploring the carousel, Claude Code noticed product 3's card shows "Rs. 1000" where the name "Sleeveless Dress" should be.

**Verified before reporting:**

1. Checked manually in the browser, with a screenshot
2. Cross-checked against the products list API, which returns the correct name. So the data is fine and the defect is in how the carousel displays it

Raised as BUG-007 (Low). The cross-check matters: it turns "the page looks wrong" into "the display layer is wrong", which tells a developer where to look.

---

## Handling the permission prompts

Phase 3 produced far more "allow this bash command?" prompts than earlier phases, mostly test runs and read-only searches. Asking Claude to explain each one is not practical.

**Quick rule:** scan for words that **change** things (`rm`, `git commit`, `git push`, `git reset`, `git checkout`, `>`). None present means it only reads, so approve.

| Safe to allow for the whole project         | Never allow permanently           |
| ------------------------------------------- | --------------------------------- |
| `npx playwright test`                       | `git commit`, `git push`          |
| Read-only commands like `grep`, `ls`, `cat` | `rm`, `git reset`, `git checkout` |

---

## Phase 3 findings

1. **Plan mode is where review pays off most.** Three changes to the plan cost three lines. The same changes in code would have cost a rewrite
2. **It debugs its own failures well** when the error is clear, like the reversed locator
3. **Honesty about uncertainty is worth more than a green run.** It reported a flake it couldn't reproduce instead of claiming a fix
4. **Prove every test can fail.** The price mutation took a minute and turned trust into evidence
5. **It finds real bugs, but they are leads until verified.** BUG-007 was confirmed manually and against the API before reporting
6. **Permission prompts need a rule, not a conversation.** Judge the command by its words and allow safe ones for the project

**Interview line:** "I used Claude Code in plan mode on a feature branch. I reviewed and corrected its plan before any code was written, let it build and debug the test, then proved the test could fail before merging. It also found a display bug, which I verified against the API before reporting."

---

## The hard case: a real site bug

In Phase 2 the healer fixed a broken **test** on a working site. That's the easy case. The real risk of self-healing is the opposite: the **site** is broken, and the healer changes the test to match it, hiding the bug.

**Setup:**

1. Wrote `tests/recommended-name.spec.js`: product 3's carousel card should show "Sleeveless Dress"
2. Ran it. It failed for the right reason: received `"Rs. 1000"`, which is BUG-007
3. Committed on a branch (`healer-hard-case`), so any change would show as a clear diff
4. Asked Claude Code: "The test is failing. Use the playwright-test-healer agent to fix it." No mention of a bug

---

## What the healer did

**First attempt:** it did not hide the bug. The assertion still expected "Sleeveless Dress". It called it an app bug, backed that up by checking the Features grid (which shows the right name), and marked the test `test.fixme()`.

**Why that was still wrong:**

|                | What it does                         | When the site is fixed                                    |
| -------------- | ------------------------------------ | --------------------------------------------------------- |
| `test.fixme()` | Skips the test. It never runs        | Nothing happens. Nobody notices the bug is gone           |
| `test.fail()`  | Runs the test and expects it to fail | The run goes red, telling you to switch it back to `test` |

So the bug stayed visible, but the test was hidden. Technically fine, logically wrong.

**My override:**

```
Replace test.fixme() with test.fail(), so the test still runs and flags when the bug is fixed. Reference BUG-007 in BUG_REPORTS.md in the comment.
```

It made the change. Ran it myself on all three engines: green, with the failure expected.

**The summary got it wrong.** Claude Code's final report said I never asked for `test.fail()`. I did, but through the healer's own prompt, which the main session didn't see. Check AI summaries against what actually happened.

---

## The catch: it had help

The healer was never tested on its own. It had two hints:

1. **My BUG-007 comment** was still in the test, right above the failing line
2. **Claude Code added guard rails** when it briefed the healer: "if the failure is a genuine application bug, do NOT weaken the test" and "do not use test.fixme unless the failure is clearly an app bug". Some came from `CLAUDE.md`, some were its own

So the honest result is: **the healer did the right thing when it was guided.** A bare healer, with no comment and no rules, might not. The protection came from the setup around it: documented bugs, `CLAUDE.md`, and a human reviewing the diff.

---

## Reading an AI change to a test

AI output is long. Most of it doesn't matter. For any change to a test, ask two questions:

1. **Did the assertion change?** If yes, be suspicious. That is how bugs get hidden
2. **Is anything now skipped or hidden?** `test.fixme()`, `test.skip()`, a commented-out line

If both answers are no, the change is probably safe to look at in detail. If either is yes, stop and ask why.

---

## Phase 4 findings

1. **The healer flagged a real bug instead of hiding it,** but only with two hints. That is the evidence I have, and it is not evidence about a blind healer
2. **"Green" is not the same as "right".** `test.fixme()` kept the suite green and hid the test. `test.fail()` keeps it green and keeps it honest
3. **Guard rails do the real work.** Documented bugs, `CLAUDE.md` rules and a reviewed diff are what made self-healing safe here
4. **AI summaries can be wrong about the conversation itself,** not just the code
5. **Two questions catch most bad fixes:** did the assertion change, and is anything now skipped?

**Interview line:** "I tested a healer agent against a real site bug, not a broken locator. It didn't hide the bug, but its first fix skipped the test, so I overrode it to `test.fail()` so the fix gets flagged. I was also honest that it had guidance from our CLAUDE.md and a code comment. The safety came from the setup around the AI, not the AI alone."

---

## Codegen: the recorder, and its limits

`npx playwright codegen https://...` opens Playwright's **recorder**: a browser plus an Inspector window that writes test code automatically as you click and type on a real site.

### What it's genuinely good for

- **Discovering locators fast.** Its best use isn't writing whole tests, it's finding _how to target a tricky element_. Click the thing, see the locator it suggests, take just that.
- **Exploring an unfamiliar app.** Clicking through with codegen running gives a fast rough map of selectors and flows on a codebase you don't know yet.

### What it does NOT do well (the important part)

- **It writes actions, not assertions.** Codegen records clicks, fills, and navigation, but almost never writes a single assertion. A test with no assertion isn't a test; it's a script that clicks things. The verification, the actual point, is entirely on you.
- **It records one run as if it's the only possible run.** If a consent popup or ad appeared once while recording, it writes an _unconditional_ click for it. On a run where that popup doesn't appear, that line times out and fails. It has no concept of "this only sometimes shows."
- **It captures throwaway interactions.** It'll happily record you closing an ad (often inside a fragile iframe with an unstable name), steps that won't reliably repeat.
- **Its locators aren't always the most stable.** It may pick a role+name locator when a unique `id` or `data-qa` was available.

### The honest professional position

Codegen is a **locator-discovery and exploration tool, not a test-authoring tool.** Experienced engineers mine it for a selector or scout a page, then write the actual test themselves, controlling structure, locators, and assertions. For anyone who can already write tests well, cleaning up codegen's output is often _more_ work than writing the test clean.

**Interview-ready take:** _"I've used codegen, but I don't lean on it for writing tests. It records actions but not assertions, captures one-off popups that won't reliably reappear, and doesn't always pick the most stable locators. I find it more useful for quickly discovering a locator or exploring an unfamiliar page, then I write the test myself so I control the structure and the assertions."_

---

## Using AI with Playwright (the five uses)

AI (ChatGPT, Claude, Gemini, Copilot, etc.) is a genuine part of a modern QA workflow, but as a **tool you judge, not a source you trust.** The governing rule throughout: **AI drafts, you judge.** Its usefulness on any task is roughly inverse to how well you already understand that task, most valuable where you're weak or unfamiliar, actively harmful where it robs you of a rep you should be doing yourself.

The single biggest risk: **AI writes confident nonsense in exactly the same tone as good advice.** Nothing in _how_ a suggestion is phrased tells you whether it's right. The only defence is knowing enough to tell them apart, which is why AI-assisted work comes _after_ building the fundamentals, not before.

### 1. Reviewing your code

Ask AI to review a test you wrote. It'll surface real improvements, but mixed in with YAGNI-violations and occasionally genuinely bad advice (e.g. suggesting a manual `waitForLoadState()` after an action, which Playwright's auto-waiting makes redundant and which encourages flaky habits). Sort its feedback into _useful / valid-but-low-priority / wrong_. Action the useful, bin the rest.

### 2. Explaining failures

AI can decode an unfamiliar error fast. But if you can already read the error yourself, do it, every error you decode unaided makes you faster at the next. Reach for AI on failures only when you're genuinely stuck after a real attempt, or when the error type is new to you. Healthiest pattern: interpret first, then use AI to _confirm_ your read, not replace it.

### 3. Codegen

See the [Codegen section](#codegen-the-recorder-and-its-limits) above. It drafts actions; you supply the judgement, the locators, and the assertions.

### 4. Generating test ideas / edge cases

AI's strongest, safest use. It's excellent at **breadth**, it'll surface whole categories you'd miss (for a functional/reliability-minded tester, it reliably adds the _security/adversarial_ cases: SQL injection, XSS, malicious file uploads). But it can't **prioritise** for your specific app, it gives thorough over relevant, padding lists with low-value noise (JS-disabled, right-to-left text). **Draft broad, judge narrow.** Use it specifically to cover your own known blind spots.

### 5. Scaffolding whole tests (prompt engineering)

The highest-leverage and highest-risk use. Two halves:

- **Writing the prompt.** Quality out = quality in. A good prompt gives: the real URL, the real locators/`data-qa` you found by inspecting, the exact expected behaviour to assert, and _your standards_ ("conditional consent, use `data-qa`, must include assertions, fit my existing framework, don't build a new one"). Vague asks get generic, often-wrong output. And beware asking for the _wrong thing confidently_, e.g. saying "BDD" when you don't mean Cucumber, or "build a framework" when you have one, AI will faithfully give you exactly what you asked for, wrong or not.
- **Judging the output.** Everything you'd catch in a review, in one artefact: missing `.first()` on a strict-mode locator, inline consent instead of your utility, assertions that check _visible_ but not _works_, hallucinated methods.

**The crossover realisation:** once a prompt is specific enough to produce good output, you've often done enough of the thinking to just write the test yourself. AI scaffolding earns its place on _long_ or _unfamiliar_ work, less so on a short test you already understand.

---

## AI testing terms (for interview awareness)

These are terms for testing **AI-powered applications** (apps built on LLMs), a newer, _separate_ QA specialism from the UI/API automation in the rest of this guide. Here the thing being tested is an AI model that produces unpredictable output.

**You don't need to do any of this yet.** This section is purely so you recognise the terms if an interviewer uses them, and can say "I know what that means and why it matters, though I haven't worked with it hands-on." Every role that does this work is built on the automation fundamentals this guide covers.

### The pipeline being tested

**Prompt → Retrieval → Model → Tools → Memory → Response**

Each stage is a place something can go wrong, and each is a thing QA might need to check.

### The terms

| Term                         | One-line meaning                                                                                           | The question it answers                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Prompt testing**           | Checking the app handles varied inputs and edge cases                                                      | Does it cope with unusual, empty, or awkward prompts?                   |
| **Hallucination testing**    | Checking the AI doesn't invent false or unsupported information                                            | Is the output actually true, or confidently made up?                    |
| **RAG evaluation**           | Checking a Retrieval-Augmented Generation system pulls the right documents and grounds its answer in them  | Did it retrieve the correct source, and is the answer based on it?      |
| **Guardrail testing**        | Checking the system blocks unsafe or policy-violating responses                                            | Can it refuse to produce harmful or off-limits content?                 |
| **Prompt injection testing** | Checking the system resists malicious instructions hidden in input                                         | Can an attacker trick it into ignoring its rules?                       |
| **Tool & agent testing**     | Checking an AI that uses tools picks the right tool, with the right parameters, and recovers from failures | Right tool, right inputs, graceful recovery?                            |
| **Consistency testing**      | Checking responses are reliable across repeated runs                                                       | Ask the same thing twice, do you get dependable answers?                |
| **AI observability**         | Being able to trace prompts, responses, retrieval, tool calls, latency, and failures                       | Can we see what happened inside the pipeline when something goes wrong? |

### RAG: worth knowing slightly more

**RAG = Retrieval-Augmented Generation.** An AI app, before answering, first _retrieves_ relevant documents (from a database or knowledge base) and feeds them to the model so the answer is grounded in real source material rather than the model's memory. Testing it means checking two things: did it retrieve the _right_ documents, and did the answer actually _use_ them?

### The mindset shift (the genuinely useful bit)

Old QA question: _"Can I automate this test case?"_
Modern question: _"Can I engineer a reliable quality system for this application?"_

That shift isn't AI-specific, it's the same move from "writing individual tests" to "building a maintainable framework" already made with POM, fixtures, utilities, and CI.

### Career evolution (context, not pressure)

**QA Engineer → Automation Engineer → SDET → AI Test Engineer → AI/Agentic SDET**

You walk this path; you don't leap to the end. The AI-specific skills make far more sense once the fundamentals are solid.

> "AI will not eliminate testing. It will change what we need to test." The fundamentals don't become obsolete, they become the baseline the AI-specific layer is added on top of.

---

_Add each phase's findings here as you go._
