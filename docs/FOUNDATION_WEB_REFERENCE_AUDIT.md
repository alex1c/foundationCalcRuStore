# Foundation web reference audit

**Source found:** yes — Calculator #1 at `D:\petProject\calc1`  
**Primary files:**

- `src/lib/calculators/foundation.ts`
- `src/components/calculators/foundation-calculator.tsx`
- `src/app/[locale]/construction/foundation/page.tsx`

Also noted (not primary for this audit): `D:\petProject\first-calc` has separate strip/slab/pile calculators with a clearer perimeter×section concrete model.

**Website project was not modified.**

## Existing website capabilities

- Types: strip, slab, columnar (rectangular only)
- Concrete volume by type
- Single rebar diameter / spacing / layers inputs
- Formwork area
- Concrete grade → cement / sand / gravel / water quantities
- Reserve percentage on concrete (and claimed on rebar weight, but see below)
- UI labels in Russian via next-intl

## Existing formulas (website)

### Strip volume

```text
outerVolume = L × W × H
innerVolume = (L − 2×wallThickness) × (W − 2×wallThickness) × H
volume = outer − inner
```

Assumes rectangular closed loop and `wallThickness` = strip width.

### Slab volume

```text
L × W × thickness
```

### Columnar volume

```text
count × length × width × height
```

No circular columns.

### Reinforcement (website — simplified)

```text
rebarDensity ≈ 100 m per m³ concrete
totalLength = volumeWithReserve × 100 × layers
weight = totalLength × table(diameter)
count = ceil(totalLength / 12 m)
```

`rebarSpacing` is accepted in the input/UI but **not used** in the length formula.

### Formwork (website)

- Strip: `2×(L+W) × H × 2` (outer perimeter × height × “both sides”)
- Slab: perimeter × thickness
- Column: column perimeter × height × count

### Materials

Grade tables (M200/M250/M300) × volume with reserve → cement/sand/gravel/water.

### Rounding

Many outputs rounded to 2 decimals inside the calculation result (hidden presentation coupling).

## Useful functionality retained

| Topic | Retained / adapted |
|-------|--------------------|
| Three foundation types | Yes (column renamed; circular added) |
| Explicit reserve % | Yes, clearer split of base/reserve/final |
| Formwork as separate estimate | Yes, with documented assumptions |
| Diameter → mass table idea | Replaced by `d²/162` with tests vs handbook |
| Strip rectangular outline idea | Yes, via centreline (equiv. to outer−inner when valid) |

## Questionable / simplified logic discovered

1. **Reinforcement density 100 m/m³** — not geometric; ignores spacing input.
2. **Spacing unused** despite being a required UI field.
3. **Layers multiplies density** without a geometric grid model.
4. **Reserve applied before rebar** (`volumeWithReserve` feeds density) — mixes concrete waste into steel estimate.
5. **`rebarWeightWithReserve` equals `rebarWeight`** — reserve on steel not actually applied.
6. **Strip formwork** `perimeter × height × 2` on outer perimeter only — does not match inner+outer faces of a hollow rectangle; naming is ambiguous.
7. **Early Math.round** inside domain results.
8. **Concrete mix materials** bundled into foundation calculator (product scope overlap with concrete calculator).

## Changes made for mobile

| Area | Mobile engine |
|------|----------------|
| Units | Canonical mm / mm³ / mm² |
| Strip modes | total-length + rectangular-outer (centreline) |
| Columns | rectangular + circular |
| Reinforcement | Geometry-based per type; user parameters |
| Mass | `d²/162`, tested for Ø6–16 |
| Reserve | Explicit on concrete only; exposed separately |
| Trace | Structured steps; formwork assumptions listed |
| Mix materials | Out of scope for this app |
| Rounding | Presentation helpers only |

## Formulas deliberately not copied

- `100 m rebar / m³ concrete × layers`
- Standard 12 m bar piece counts as a primary result
- Cement/sand/gravel/water from grade tables inside foundation
- Hidden 2-decimal rounding inside domain outputs
- Using `rebarSpacing` as a required field while ignoring it mathematically

## Discrepancies vs website examples

Website defaults (strip): wall thickness 0.3 m, rebar Ø12, spacing 20 cm, layers 2, reserve 10%, grade M200.

Mobile defaults (strip total-length example): 36×0.4×1.5 m, reserve 10%, geometry-based rebar (4 Ø12 longitudinal + Ø8 stirrups @ 200 mm, cover 50 mm).

For the same rectangular outer strip dimensions, **concrete volume** matches website outer−inner when strip width fits. **Reinforcement mass will differ substantially** by design (geometry vs density rule). Formwork for rectangular-outer uses outer+inner faces × H, which differs from website’s outer-perimeter×H×2 model.

## Conclusion

Website remains a useful product/UX reference for types and reserve. Its reinforcement and some formwork/mix choices are intentionally **not** treated as mathematical truth for the mobile engine.
