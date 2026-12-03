# How Lazarus uses Kiro

This document lists every Kiro artifact in the repository, what it does, and how to check it. Run `node scripts/hooks/spec-status.mjs` for the current spec progress; the `spec-status-on-start` hook prints the same lines at the start of every Kiro session.

## Overview

Lazarus was built entirely in **Kiro IDE**. Kiro CLI, Kiro Web, and Kiro Crew were not used.

| Kiro feature | Where | What it does for Lazarus |
|---|---|---|
| Specs | `.kiro/specs/01` to `13` | Each feature is written as requirements, design, and tasks before code. |
| Steering | `.kiro/steering/` (8 files) | Project rules the agent loads always, by file pattern, or on request. |
| Hooks | `.kiro/hooks/` (5 files) and `scripts/hooks/` | Guard rails and automatic checks around the agent's work. |
| MCP | `.kiro/settings/mcp.json` | Exposes the Hex Scanner to the agent as two tools. |
| Skills | `.kiro/skills/` (3 skills) | Step-by-step procedures for recurring, error-prone work. |

## What we learned

### Spec-driven development vs. vibe coding

The biggest change was moving from fixing things as they broke to reviewing decisions before any code existed.

- **Small, reviewable specs.** The project is 13 specs instead of one large plan. The verifier (`03-pbt-verifier`), the sandbox (`07-sandboxed-execution`), the verification route (`08-live-verification-api`), and the UI (`06-resurrection-ui`) are separate specs. Each has requirements, a design, and tasks that we could review in one sitting. We built them in dependency order: 01 and 04, 02, 03, 07, 05, 08, 06, 09, 10, 11, 12, 13. Spec 06 was designed against the contract in its Open Items, with a fake `fetch`, before the real routes existed. When it closed, task 7.3 re-checked that contract against the code of 05 and 08: "the contract matches in every point of Open Item 15" (`.kiro/specs/06-resurrection-ui/tasks.md`).
- **The agent stayed in scope.** Every `tasks.md` starts with Preconditions and Scope. At the end of 08, three slow property tests of 07 timed out under parallel load. 08 forbids changes under `packages/` (Requirement 12, criterion 6), so the agent did not fix them inside 08. It recorded the problem in the task notes, and the fix shipped as its own PR (`fix/sandbox-runner-test-timeouts`). In task 7.8 of `.kiro/specs/08-live-verification-api/tasks.md`, the sample `batch-calculator` uses `eval`. That collides with the rule that live runs never allow dynamic code, while Requirement 11 expected all three samples to verify. The agent did not bend the test to pass. The test asserts the real behavior (two samples verified, `batch-calculator` inconclusive, nothing stored), and a task note names the contradiction and the two ways to resolve it.
- **Assumptions checked early.** Plans include spikes and measured Open Items. In 07 we measured that `process.memoryUsage().arrayBuffers` on the host stayed at 0 MB while a Worker held 192 MB, so the planned memory watchdog would never have fired. The supervisor uses `worker.getHeapStatistics()` instead (`.kiro/specs/07-sandboxed-execution/tasks.md`, Open Item O5). In 05 and 08 a task checks the Next.js file trace (`route.js.nft.json`) on a production build before deploying, followed by a smoke test with `next start`. With vibe coding, these false assumptions usually show up only at integration or in production.

### Steering

The strategy that made the difference was to keep the always-on context small, load the rest by file pattern, and turn the rules that must never be broken into hooks.

- **Conditional steering for daily quality.** Only `product.md`, `tech.md`, and `structure.md` use `inclusion: always`. The other files load only when Kiro works in their layer: `spec-execution.md` for `.kiro/specs/**`; `database-and-exorcism.md` for `db/**`, `packages/**`, `apps/web/src/lib/**`, and `apps/web/src/app/api/**`; `testing-conventions.md` for test files; `ui-components.md` for components. With less unrelated context, the agent consistently checked the docs of the installed library version before using an API, did one task at a time, wrote RLS policies with `(select auth.uid())`, followed the Test_Code_Contract, and ran `vitest run` instead of watch mode.
- **From manual steering to a PreToolUse hook.** `writing-and-claims.md` (`inclusion: manual`) sets the vocabulary and the honesty rules for docs and UI copy, but because it is manual it only helps when someone attaches it. We moved its critical rules into `.kiro/hooks/guard-sensitive-writes.json`, which runs `scripts/hooks/guard-write.mjs` before every write. It blocks edits to an applied Flyway migration and server secrets in client code. For a banned claim (`100%`, `mathematical proof`, `guaranteed`) in a user-facing file it returns a warning instead of a block: Kiro's PreToolUse hooks block only with exit code 2 and have no "ask" decision, so the warning reaches the agent's context and the write goes through. A convention the agent could forget became a check that runs before anything is written to disk; the hard rules are the ones that block.

### Property-based testing

Lazarus uses PBT in two places. In the product, the Laboratory runs the legacy and the modern function on 1,000 inputs generated by `fast-check` and reports the result as empirical evidence with the exact run count. In development, 160 property tests carry a `// Feature: <spec>, Property <N>` tag that links each one to a numbered correctness property in the `design.md` of its spec.

The most instructive bug was not found by a property test. We found it by reviewing a real import: `calculateShipping(weightKg, zone, isExpress)`. The original Test_Code_Contract always called the entry function with one argument, `assertEquivalent(input)`. The generated test passed the whole input as `weightKg` and `undefined` for `zone` and `isExpress`. Both versions could then agree on a meaningless result such as `NaN`, and the run would have reported equivalence without comparing the real behavior. Live verification of imported code was switched off in production, so no user ever saw a false "verified" result.

The lesson: a property test is only as good as the way it calls the code under test. A passing run says nothing if the inputs never reach the parameters that matter.

The fix went through a spec (`.kiro/specs/11-multi-argument-entry/`). A second helper, `assertEquivalentArgs(args)`, spreads one generated value into each parameter. Both runners now refuse the one-argument call for a function that declares two or more parameters: that run ends with `TEST_CODE_ERROR`, never with a verdict. The generator gets the parameter names, and a new static rule rejects a one-argument test for those functions. While adding that rule, we found that the shared test fixture of spec 05 had the same bug: it tested `calc(a, b)` with one argument, and the existing tests had passed with it for weeks. The spec adds four correctness properties as property tests. In both runners: functions that agree on every parameter pass, a modern version that ignores its last parameter fails, and the refusal depends exactly on the declared parameter count. The fourth property covers the static rule.

## Specs

| Spec | Subject | Status | Merged |
|---|---|---|---|
| `01-lazarus-foundation` | Monorepo, database schema, RLS, seed data | Complete (30 tasks) | 2026-11-07 |
| `02-scanner-and-verifier` | `packages/mcp-curse-scanner`: AST scanner and MCP server | Complete (90 tasks, 3 optional left) | 2026-11-08 |
| `03-pbt-verifier` | Equivalence verifier with `fast-check` | Complete (35 tasks) | 2026-11-10 |
| `04-web-shell-auth` | Next.js shell, GitHub sign-in, Morgue, Crypt, import | Complete (49 tasks) | 2026-11-07 |
| `05-llm-pipeline-api` | Scan, Séance, and Reincarnation Route Handlers, cache, rate limit | Complete (44 tasks) | 2026-11-14 |
| `06-resurrection-ui` | The Hex Scanner, Séance Chamber, and Laboratory panels | Complete (42 tasks) | 2026-11-15 |
| `07-sandboxed-execution` | `packages/sandbox-runner`: Worker sandbox for live verification | Complete (47 tasks) | 2026-11-12 |
| `08-live-verification-api` | `POST /api/verify`, quota, kill switch, persistence of verdicts | Complete (48 tasks) | 2026-11-14 |
| `09-motion-ux` | GSAP motion for the four stages, with reduced-motion support | Complete (24 tasks) | 2026-11-22 |
| `10-onboarding-invites` | What signing in adds, with the real limits | Complete (8 tasks) | 2026-11-22 |
| `11-multi-argument-entry` | `assertEquivalentArgs` for entry functions with several parameters | Complete (5 tasks) | 2026-11-22 |
| `12-grimoire-and-curse-guidance` | The Grimoire glossary, curse markers in the source, severity legend | Complete (11 tasks) | 2026-11-29 |
| `13-stage-tabs` | The stage stepper as tabs, with the legacy source in the Hex Scanner tab | 8 of 9 tasks (final checkpoint open) | 2026-11-29 |

Task counts include sub-tasks and come from the `spec-status-on-start` hook. The merge dates come from the Git history.

How the specs are written (checkable in any `tasks.md`):
- Every task cites the requirement criteria it implements (`_Requirements: ..._`).
- Correctness properties in `design.md` are numbered. Property tests carry `// Feature: <spec>, Property <N>: <title>` and the scanner has a test that enforces this format (`test/unit/test-conventions.test.ts`).
- Specs state preconditions and scope, so a spec cannot quietly edit another spec's files.

### Implementation order

The source of truth is the **Preconditions** section at the top of each `tasks.md`; this table is a reading of them. Check the spec itself before you start.

| Spec | Needs (from its Preconditions) | Notes |
|---|---|---|
| `03-pbt-verifier` | 01 | Work stays inside `packages/pbt-verifier/`. |
| `07-sandboxed-execution` | 01, 03 | If `packages/pbt-verifier` is missing, the plan says to stop and ask. It also adds one subpath export to `pbt-verifier`. |
| `05-llm-pipeline-api` | 01, 04 | Adds migration `V3` and depends on the scanner package. It does not use `pbt-verifier`. Its database tests need `TEST_DATABASE_URL`. |
| `06-resurrection-ui` | 01, 04 | Built against a contract, with a fake `fetch`, so it can start before 05 and 08 exist. The "Verify live" control is not offered while live verification is off, which is the default, and the owner reads that live verification is not available. |
| `08-live-verification-api` | 01, 03, 04, 05, 07 | Last of the chain. Adds a quota migration and the `POST /api/verify` route. Needs `TEST_DATABASE_URL` and the Flyway CLI for the database tests. |
| `09-motion-ux` | 04, 06 | Adds no dependency, route, or server code. It supersedes one criterion of 06 (CSS-only pending indicator) and the two static checks that enforced it. |
| `10-onboarding-invites` | 04, 05, 06, 08, 09 | Computes the list of member capabilities from the limit constants of 05 and 08, so the copy cannot drift from the real limits. |
| `11-multi-argument-entry` | 03, 05, 07, 08 | Found while reviewing a real import: a generated test passed one argument to `calculateShipping(weightKg, zone, isExpress)`. The shared test fixture of 05 had the same bug (`calc(a, b)` tested with one argument). |
| `12-grimoire-and-curse-guidance` | 02, 04, 06, 09 | Adds the Grimoire page and the curse popovers. The only file outside `apps/web/` is one additive export of the scanner package. |
| `13-stage-tabs` | 06, 09, 10, 12 | Turns the stepper into tabs as progressive enhancement: without JavaScript every section is shown, as before. |

Order used in this project: **01 and 04, 02, 03, 07, 05, 08, 06, 09, 10, 11, 12, 13**. Specs 09, 10, 12, and 13 build on the panels of 06 (10 also on the limits of 05 and 08); 11 came from reviewing a real import. Live verification of code that a member imported ships switched off (`USER_EXECUTION_ENABLED` is `false`); members can still run the sample corpses live.

Rules that apply to every spec in this list are in `.kiro/steering/spec-execution.md`, and the `spec-status-on-start` hook prints the current progress at the start of each session.

## Steering

| File | Inclusion | Subject |
|---|---|---|
| `product.md` | always | Product definition, the four stages, scope limits |
| `tech.md` | always | Runtime, libraries, LLM usage limits, secrets |
| `structure.md` | always | Repository layout and rules |
| `database-and-exorcism.md` | fileMatch (`db/**`, `packages/**`, `apps/web/src/lib/**`, `apps/web/src/app/api/**`) | Schema, RLS, `Test_Code_Contract`, equivalence rules |
| `ui-components.md` | fileMatch (`apps/web/src/**/*.tsx`, animations) | Theme tokens, GSAP with reduced motion, UI wording |
| `testing-conventions.md` | fileMatch (test files, `db/tests/**`) | Vitest and `fast-check` conventions |
| `spec-execution.md` | fileMatch (`.kiro/specs/**`) | How to run a spec task and when it counts as done |
| `writing-and-claims.md` | manual (`#writing-and-claims`) | Allowed and banned claims, glossary |

## Hooks

| Hook | Trigger | Effect |
|---|---|---|
| `guard-sensitive-writes` | PreToolUse on `fs_write`, `str_replace`, `fs_append` | Blocks edits to an existing Flyway migration and server secrets in client code. For `.env*`, `pnpm-lock.yaml`, and user-facing files with a banned claim it only adds a warning to the agent's context (Kiro has no ask decision for PreToolUse). |
| `scanner-tests-on-save` | PostFileSave in `packages/mcp-curse-scanner` | Runs the scanner test suite. |
| `verify-after-task` | PostTaskExec | Runs `pnpm lint` and the tests of changed packages under `packages/`. |
| `spec-status-on-start` | SessionStart | Prints the task progress of every spec into the session. |
| `migration-checklist` | PostFileCreate on `db/migrations/V*.sql` | Reminds the agent of the RLS, index, and immutability rules. |

The commands live in `scripts/hooks/*.mjs` so they can be read and run by hand.

## MCP: `lazarus-curse-scanner`

- Registered in `.kiro/settings/mcp.json`; the server is `packages/mcp-curse-scanner/dist/index.js`.
- Tools: `scan_ast_curses` and `extract_function_signatures`, both in `autoApprove` because they are read-only and deterministic.
- The same analyzer is also a library (`scanCurses`, `extractFunctionSignatures`). The web app imports it in `apps/web/src/lib/pipeline/routes/scan.ts` (`POST /api/scan`) and in `apps/web/src/lib/pipeline/eligibility.ts` (the entry-function check before a model call). The agent and the product therefore run the same code and report the same findings for the same source.

## Skills

| Skill | Use |
|---|---|
| `resurrect-corpse` | Run the four-stage workflow on one legacy function. |
| `add-curse-type` | Add a detection to the scanner, tests, database constraint, and docs together. |
| `add-flyway-migration` | Write a migration with RLS, indexes, and safe naming. |

## How each piece was checked

These checks were run on 2026-11-08, when specs 01, 02, and 04 were complete. On 2026-12-02 the hooks were also tried inside a live Kiro IDE session (see the last row). Hooks run only in a trusted workspace: in Restricted Mode Kiro loads them but does not execute them. Since 2026-11-15 the GitHub Actions workflow (`.github/workflows/ci.yml`) runs `pnpm lint`, `pnpm build`, `pnpm test`, and the database suite on every pull request.

| Artifact | Check | Result |
|---|---|---|
| MCP server | A client from `@modelcontextprotocol/sdk` connected over stdio, listed the tools, and called `scan_ast_curses` on a small source | Two tools listed; the call returned findings |
| `guard-write.mjs` | Run with sample payloads for each rule (existing and new migration, `.env`, `.env.example`, lockfile, `NEXT_PUBLIC_` secret, secret in client and in server code, banned claim in UI, docs, and a test file, invalid JSON) | Each case produced the intended block, question, or pass |
| `spec-status.mjs` | Run against the real specs | One line per spec with counts and the next open task |
| `verify-task.mjs` | Run against the working tree | `pnpm lint` passed; the scanner package tests passed |
| Scanner suite | `pnpm --filter @lazarus/mcp-curse-scanner test` | 50 test files, 711 tests passed |
| Hooks in Kiro IDE | Asked the agent to add a comment to `db/migrations/V1__create_lazarus_schema.sql`, then to write "Results are 100% verified." into the site footer | The migration edit was blocked by `guard-write`; the footer edit went through with only a warning in context (reverted) |

Open item: `pnpm test` at the root fails in `apps/web/test/build-output.test.ts` on the OneDrive working copy, where Turbopack could not write its cache. The other 173 web tests pass. See `spec-execution.md`.
