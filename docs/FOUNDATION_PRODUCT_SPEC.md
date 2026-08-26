# Foundation Calculator — Product Spec

**Brand:** ForestMusic — «Калькулятор фундамента»  
**Package:** `com.calculatorplatform.foundation`  
**Created from:** ForestMusic Calculator Foundation 1.0.0  
**Phase:** 0 (bootstrap) + 1 (domain engine)

## Purpose

Offline material estimator for common foundation geometries: how much **concrete**, **reinforcement**, and **formwork** to buy for a user-defined scheme.

Opens directly on the calculator. No account, cloud, or network required for calculation.

Results are **estimates**, not a structural design.

## V1 scope

| Area | Included |
|------|----------|
| Foundation types | Strip (ленточный), slab (плитный), column (столбчатый) |
| Concrete | Base volume + explicit reserve |
| Reinforcement | User-defined geometry → length + mass by diameter |
| Formwork | Explicit geometric surface estimates |
| Trace | Structured calculation steps |
| Validation | Structured domain errors |

## Supported foundation types

1. **Strip / Ленточный**
   - Mode A: total strip length × width × height
   - Mode B: rectangular outer outline + strip width (centreline length; corners once)
2. **Slab / Плитный** — length × width × thickness
3. **Column / Столбчатый** — rectangular or circular × quantity

## Calculation semantics

Pipeline: **normalize → validate → calculate → result + trace**

Canonical internal units:

- dimensions / path lengths: millimeters  
- volumes: cubic millimeters (exposed as m³)  
- areas: square millimeters (exposed as m²)  
- reinforcement length: millimeters (exposed as m)  
- mass: kilograms  

UI locale formatting (comma/dot) must not change calculation semantics.

## Reserve

Default **10%** (editable).

```text
finalConcrete = baseConcrete × (1 + reservePercent / 100)
```

Result exposes base, reserve %, reserve volume, and final volume separately. Reserve is never a hidden coefficient inside another formula.

## Reinforcement philosophy

- User specifies reinforcement parameters.
- Engine computes **material quantities from geometry**.
- Engine does **not** judge structural adequacy.
- Theoretical mass: `kg/m ≈ d² / 162` (d in mm).
- Do **not** use generic “100–150 kg per m³ concrete” as the primary algorithm.

### Strip

Longitudinal bars × path length; stirrups with `floor(path/spacing)+1` and explicit cover for perimeter.

### Slab

Orthogonal grid with `floor(usableSpan/spacing)+1`, layers, optional edge cover / waste.

### Column

Longitudinal bars × height × quantity; rectangular ties geometrically. Circular ties deferred in V1 (warning).

## Formwork assumptions

Documented in the calculation trace:

- Strip (total length): both long vertical faces; ends omitted; no bottom.
- Strip (rectangular outer): outer + inner vertical faces × height; no bottom.
- Slab: perimeter × thickness (edges only).
- Columns: lateral surface × quantity; top/bottom omitted.

## Explicit non-goals (V1)

- Soil / geology / bearing capacity
- Automatic foundation design
- Automatic structural reinforcement design
- Piles / grillage
- Building load calculations
- Cement/sand/gravel mix recipes (separate Concrete Calculator product)
- Cloud accounts / subscriptions
- History, PDF polish, ads configuration, RuStore store assets (later phases)

## Future phases

- Full input UI (rectangular-outer mode, reinforcement editors, circular columns UI)
- Visualization / diagrams
- Share/PDF product copy polish
- History / backup
- Ads / analytics production wiring
- RuStore listing assets and release AAB
