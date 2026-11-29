# Fase 3 — Implementar el canvas aprobado

Follow `design/exam-guide-screens/design.json` and its eight artboards. Preserve the existing assessment workflow and scoring; canvas values are examples, not inputs or clinical rules. Existing phase requirements: `odd/tasks/phase-3-design.md`.

## Specs

**S1** — «apruebo el canvas implemeta los cambios»; approved views: `design/exam-guide-screens/01-equilibrio-pies-juntos.html`, `02-equilibrio-semi-tandem.html`, `03-equilibrio-tandem.html`.

**S2** — «apruebo el canvas implemeta los cambios»; approved views: `design/exam-guide-screens/04-velocidad-recorrido-1.html`, `05-velocidad-recorrido-2.html`, `06-silla.html`.

**S3** — «apruebo el canvas implemeta los cambios»; approved views: `design/exam-guide-screens/07-resultados.html`, `08-resultados-sin-datos.html`.

## Tasks

T1 — Balance stance layouts · S1 · parallel worker · `d1d2dca`
T2 — Speed and chair layouts · S2 · parallel worker · `0c80c58`
T3 — Complete and empty results · S3 · inline · `335b13a`
T4 — Verify routes and prepare web/Android web assets · S1–S3 · parent and independent browser verification · source slices above; generated assets are ignored

## Log

L1 — «apruebo el canvas implemeta los cambios»

L2 — Design reference: `design/exam-guide-screens/` and the eight artboards named in S1–S3. The original handoff remains `design/exam-redesign/02-guia-paso-a-paso.html`.

L3 — Build, lint, 86 Angular tests and 12 script tests passed. Independent Chromium verification covered light/dark at 320/390 px, the three stances, both speed trials, chair, final and empty results, and full flows with timed and unable measurements. The mobile run caught truncated progress text; it passed after the CSS fix. Earlier flow harness failures did not reproduce after scoping selectors to the active Ionic route.

L4 — Native assessment for each source slice was medium and not due. Balance, measurements and results are separate commit boundaries; confirm delivery shape before publishing. Neither an APK installation nor publication is part of this change.
