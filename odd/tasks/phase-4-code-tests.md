# Fase 4 — Código y pruebas

Base: `feat/phase-3-design` (`40953ea`, PR #6). Scope from `odd/tasks/improvement-plan.md`. Start by freezing observable behavior; do not infer new clinical thresholds from display labels.

## Specs

**S1** — «comienza la fase 4».

**S2** — «`SppbScoring` puro con pruebas, fórmulas divergentes, harness de pruebas, reglas de lint desactivadas» (`odd/tasks/improvement-plan.md`).

**S3** — «continua con el bloque 2».

**S4** — «contnua con el sigueinte bloque».

**S5** — «continua con el bloque 4».

## Tasks

T1 — Characterize and extract existing elapsed-time scoring · S1–S2 · verified · `c03b864`
T2 — Consolidate scoring formulas and verify chair preview versus the final result · S2 and S3 · verified · `dfe0eea`
T3 — Consolidate test harness and confirm Vitest runner configuration · S2 and S4 · verified · `481981c`
T4 — Audit disabled lint rules and enable verified rules in reviewable units · S2 and S5 · verified · `chore(lint)` work-unit commit

## Log

L1 — «comienza la fase 4»

L2 — Chair display labels and millisecond thresholds do not agree at some boundaries; T1 keeps the effective thresholds. Speed uses the best trial on the normal route and in final results; chair has legacy route-based fallbacks that must be characterized before their cleanup.

L3 — T1 extracted pure elapsed-time scoring without changing thresholds or workflows. Focused RED: 49 scoring cases failed as expected and 37 page tests passed. Focused GREEN: 86 passed. Full verification: 140 Angular tests, 12 script tests, lint and production build passed. Pre-existing Vitest mock-hoisting warnings remain for T3. Native assessment was medium, review not due.

L4 — «continua con el bloque 2».

L5 — T2 shares the balance sum, best gait trial and total formulas. With recorded balance and gait, the chair preview uses session values rather than stale URL scores. Partial sessions retain route fallback without conflating missing and explicit zero. Focused RED: 5 failed, 100 passed; GREEN: 108 passed. Full verification: 150 Angular tests, 12 script tests, lint and production build passed. Native assessment was medium, review not due.

L6 — «contnua con el sigueinte bloque».

L7 — T3 shares the Ionic and storage doubles without changing test assertions or production code. Angular's resolver confirmed `vitest-base.config.ts` with jsdom, one thread worker and `src/test-setup.ts`. The baseline passed 150 tests with two Vitest hoisting warnings; the final suite passed the same 150 without either warning. The 12 script tests, lint and production build also passed. Native assessment was medium, review not due.

L8 — «continua con el bloque 4».

L9 — T4 enabled the TypeScript rules against explicit `any` and unused declarations. The former found five interval handles before the type-only fix; both rules had zero violations afterward. Core `no-undef` (59 browser/timer globals) and `no-unused-vars` (19 TypeScript-related diagnostics) stay off in favor of compiler checks and the TypeScript rule. Angular `prefer-inject` found 18 constructor-injection usages and stays off to avoid a migration; the installed Angular 22 `prefer-on-push-component-change-detection` found no explicit opt-outs and stays unchanged. Both TypeScript projects passed type checks; 150 Angular tests, 12 script tests, lint and production build passed. Native assessment was medium, review not due.
