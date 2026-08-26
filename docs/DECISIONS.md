# Decisions

## 2026-08-26 — Bootstrap from ForestMusic Calculator Foundation 1.0.0

Status: Accepted

Context: Wallpaper and Tile already proved the Expo/RuStore conveyor; a reusable template exists.

Decision: Copy Foundation 1.0.0 into an independent repo (`foundation-calculator`) rather than inventing a new shell.

Why: Preserve decimal input, result shell, ads/analytics interfaces, and release scripts.

## 2026-08-26 — Separate Foundation app from Concrete Calculator

Status: Accepted

Context: Website Calculator #1 also has a concrete (mix) calculator.

Decision: This product estimates foundation geometry materials (concrete volume, rebar, formwork). Mix proportions (cement/sand/gravel) stay out of V1 / belong to a sibling product.

Why: Keeps scope small and matches the niche-app conveyor.

## 2026-08-26 — Geometry-based reinforcement, not kg/m³

Status: Accepted

Context: Website foundation calculator approximates rebar as ~100 m per m³ × layers.

Decision: Mobile engine uses user-defined bar diameters, counts, spacing, cover, and layers; mass from `d²/162`.

Why: Explainable material estimate; avoids presenting a rough density rule as if it were design.

## 2026-08-26 — Calculator does not design reinforcement

Status: Accepted

Context: Users may expect “правильную арматуру”.

Decision: UI/docs state this is a material estimator. No adequacy checks, soil data, or auto-design.

## 2026-08-26 — Canonical millimeters (and mm³ / mm²)

Status: Accepted

Context: Tile/Wallpaper use mm; website foundation used metres with early rounding.

Decision: Domain math in mm / mm³ / mm²; presenters convert for display. Presentation rounding helpers must not mutate raw results.

## 2026-08-26 — Strip rectangular-outer via centreline

Status: Accepted

Context: Website used outer−inner volume (mathematically OK when strip width fits). Spec warns against blind reuse without tests.

Decision: Implement centreline length `2×(L+W−2B)` with validation `2B < L` and `2B < W`; tests prove equivalence to outer−inner.

## 2026-08-26 — Circular column ties deferred

Status: Accepted

Context: Correct circular tie geometry needs more parameters (pitch, spiral vs hoop).

Decision: V1 computes longitudinal bars + warning `CIRCULAR_TIES_NOT_IMPLEMENTED`. Types allow adding ties later.

## 2026-08-26 — Production blocks SYSTEM_ALERT_WINDOW

Status: Accepted

Context: Expo debug overlays inject `SYSTEM_ALERT_WINDOW`; RuStore releases must not declare it unnecessarily.

Decision: Mirror Tile — `android.blockedPermissions` when `APP_VARIANT=production`.
