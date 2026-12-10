# Foldorio v1.1 — Master Engineering, Art & Classroom UX Blueprint

> **Status:** Committee-Reconciled (`R7`–`R14` unanimous across `visionary`, `ux-designer`, `parent-teacher`, `artist`) — Ready for User Sign-Off & Waves 9–12 Execution  
> **Release Target:** Foldorio **`1.1.0`** (`v1.1`, Waves 9–12, building on shipped `0.1.0` / Waves 1–8 `47bafe8`)  
> **Schema Compatibility:** **`FOLDORIO_SCHEMA_VERSION = 1`** (100% additive & backward-compatible with all v1.0 `.foldorio.json` files, IndexedDB saved worlds, multi-spread books, and `#s=` QR share links)  
> **Licenses:** App `GPL-3.0-or-later` · Pure Core Kernel (`src/core/`) `MIT` · Modular Catalog (`src/catalog/`) & User Exports `CC0-1.0`

---

## 1. Release Summary, Versioning & Feedback Traceability Matrix

Foldorio v1.0 (Waves 1–8) shipped a complete 10-world, 90-item offline-first 3D pop-up playset builder with closed-form `0° → 180°` kinematics, B&W coloring-page print, custom draw/photo cutouts, classroom batch PDFs, multi-spread books, QR sharing, and interactive 3D Build Guides.

**Foldorio v1.1 (`1.1.0`)** directly addresses real-world hands-on playtesting and classroom teacher feedback to make Foldorio feel **effortless at 60fps**, **architecturally authentic**, **unmistakably illustrated**, and **frictionless to print in schools**:

| Source | User Feedback / Discovered Root Cause | Reconciled Decision | Target Wave |
|---|---|---|---|
| **F1** | Moving objects on the 3D stage feels clunky and delayed/laggy | **`R7`** 60fps direct-manipulation drag (`createDragSession`/`previewDrag`, persistent `itemGroupsById`, grab-plane offset, rAF coalescing, floating decal quad) | **Wave 9** |
| **F2** | `S / M / L` feels forced — want dynamic mouse-drag resizing while preserving craft safety | **`R8`** Continuous 3D resize handles (Marigold corner = uniform `scale`, Sage top/side = `scaleY`/`scaleX`) clamped via `computeSafeResizeBounds()` + compact `− 100% +` Selection Pill stepper | **Wave 9** |
| **F3** | Clicking the 3D plaque should jump straight to Title & Book-Report Plaque controls | **`R9`** Always-clickable 3D plaque (populated + non-printing empty ghost placeholder), plaque card moved to TOP of `Decor & Title`, auto-focus + select starter text | **Wave 9** |
| **F4** | Left-sidebar theme scrolling in *Buildings & Props* (and *Characters*) feels awkward | **`R10`** Sticky Theme Picker + `[ ★ This World \| All ]` segmented toggle (defaults to current world) + 2-column visual popover + grouped `All` grid with active world first | **Wave 9** |
| **F5** | Triangular V-folds feel wrong for architectural pieces (*Grand Castle Keep*, *Red Barn & Windmill*); want better fold styles & taller/multi-tier buildings folding 100% flat | **`R11`** New 2-story **`tiered-stage`** fold-flat primitive (`0° → 180°`, `2·t` clearance, optional lateral tower offset) + mixed-tab tall `parallel-stage`; migrate 5 centerpieces + 3 mid-stage props + upgrade 3 tall props + add **5 new tall multi-tier buildings** | **Wave 10** |
| **F6** | Cut-out print sheets should have NO fold lines over artwork; want a separate compact B&W Fold-Guide sheet with independent teacher copy counts | **`R12`** New `foldGuideStyle: 'clean'` default (for BOTH Color & B&W Coloring-Page) + new pure-core **`src/core/export/foldGuide.ts`** compact B&W Fold-Guide sheet + independent Print Sheet & Batch Print teacher controls (`[Summary → Fold-Guides → Cut-Outs]`) | **Wave 11** |
| **F7** | Some assets look low-effort / unrecognizable without reading labels (e.g., *Swaying Kelp Forest*) | **`R13`** Full storybook art overhaul across all 10 worlds (Tier A 10 critical redraws starting with `reef-kelp-forest`, Tier B groves/toppers/props, Tier C all 10 cross-bridges) + shared pure-TS art helpers | **Wave 12** |
| **F8** | Add more Characters (standees) for each theme | **`R14`** Expand all 10 worlds from 2 → **5 Scissors-Safe closed-base A-frame standees** (**+30 new → 50 total**, ordered Core +2 / Bonus +1, complete front + back art, EN + DE) | **Wave 12** |
| **Bug B1** | *Discovered in audit:* `renderRecipeThumbnailSvg` (`src/app/ui/types.ts`) caps at 18 primitives, ignores `stroke:'none'`, `opacity`, `shade`, `smooth`, `ridgeCrestProfile`, rendering glow halos/blush/shadows as opaque black-outlined blobs | **`R10`** Full-fidelity SVG thumbnail renderer upgrade (renders `tiered-stage`, clips silhouettes & crests, honors `opacity`/`shade`/`smooth`/`stroke:'none'`, removes 18-primitive cap) | **Wave 9** |
| **Bug B2** | *Discovered in audit:* `scene/index.ts:270` lacks grab-plane offset, causing tall buildings to violently jump toward cursor on drag start | **`R7`** Horizontal grab plane at `y = hitPoint.y` (or `baseBack` plane for backdrop decals) + `grabOffsetMm` | **Wave 9** |
| **Bug B3** | *Discovered in audit:* `src/core/export/shared.ts:630` hard-forces `'on-piece'` in `'coloring-page'` mode, ignoring user/default `foldGuideStyle` | **`R12`** Remove override so `foldGuideStyle: 'clean'` applies uniformly to both Color Print and B&W Coloring-Page | **Wave 11** |
| **Bug B4** | *Discovered in audit:* `palette.ts:920-926` edits only `title`/`author`, so German (`de`) edits are masked by starter `titleDe`/`authorDe` on the 3D plaque | **`R9`** Sync active locale field (`titleDe`/`authorDe` when `locale === 'de'`) on plaque edits | **Wave 9** |

---

## 2. Reconciled v1.1 Engineering & Design Decisions (`R7`–`R14`)

All decisions strictly uphold `AGENTS.md` invariants: `src/core/` 100% pure TypeScript (`MIT`, zero Three.js/DOM/WebAudio/network, Vitest `< 1s`), exact millimeters (`mm`), degrees in public APIs, explicit `160 gsm` (`0.20 mm`) & `250 gsm` (`0.30 mm`) thickness clearances, Three.js WebGL2 only (`5175`), strict zero TTS / zero human voice, bilingual EN + DE, zero greeting cards / automata / freeform origami, and the **1-Sheet A4 & US Letter Starter CI Gate**.

| ID | Domain | Locked v1.1 Specification |
|---|---|---|
| **R7** | **60fps Direct-Manipulation Drag** | Separate hot-path visual drag from heavy recompute. `stageMesh.ts` tracks persistent `itemGroupsById` keyed by `ownerObjectId ?? mechanismId` (selection mutates emissive + rig in `< 0.2 ms` with zero rebuild). `pointerdown` captures grab plane + `grabOffsetMm` and calls `createDragSession(doc, targetId, catalog)` once. rAF-coalesced `pointermove` calls `previewDrag(session, rawPosMm)` (`< 0.5 ms`, zero `verifyScene`/`unfoldScene`/`refreshAllUI`), translating only the dragged `THREE.Group` (`y + 0.8 mm` lift) with a Sage Landing Pad Ghost (or floating quad for decals — zero `1536×1024` repaints). `pointerup` runs one atomic `commitDocument` (1 Undo step) or 140 ms spring-back on invalid/cancel. |
| **R8** | **Continuous 3D Mouse-Drag Resize** | `PlacedObject` gains optional `scaleX?: number` & `scaleY?: number` (schema bounds widened to `[0.5, 2.0]`, encoded compactly in QR share as optional `sx`/`sy`; standees/decals remain uniform `scale`). `computeSafeResizeBounds(doc, targetId, catalog)` (`< 0.5 ms`, cached on select/handle-down) computes exact Play-Mode (R3 Scissors-Safe) & Craft Pro (hard floor) min/max bounds including `0°` fold-flat reach and neighbor tab clearance. 3D Resize Rig (`resizeRig.ts`) renders screen-compensated `>= 44 CSS px` invisible hit spheres on a **Marigold corner knob** (`⤢` uniform `scale`) and **Sage top/side knobs** (`↕` `scaleY`, `↔` `scaleX` when allowed), with `100%` magnetic detent, floating live `%` chip (*"Max safe size"* at cap), 60fps `group.scale` preview, and 1 Undo commit on release. Selection Pill replaces `S / M / L` with a `>= 44 px` **`−  100%  +`** stepper (tap `%` to reset). |
| **R9** | **1-Click 3D Plaque → Book-Report Editor** | Move `Title & Book-Report Plaque` card to the **TOP** of `Decor & Title` (above stamps). Both populated plaques and a subtle **non-printing** dotted placeholder ghost when empty (`120 × 15 mm` at `front-apron`, hidden in snapshots/Build Guide/SVG/PDF) are raycast-clickable (`hit.kind === 'caption'`) with hover glow. Clicking switches to `Build` → `Decor & Title`, scrolls/pulses `.f-caption-editor` (`1.4s`, respects `prefers-reduced-motion`), and **focuses + selects `titleInput`** for instant overwrite. Fixes German `titleDe`/`authorDe` sync bug. |
| **R10** | **Left Palette Theme Picker & Full-Fidelity Thumbnails** | Replace the cramped 11-pill horizontal scrollbar with a sticky 2-part header: a full-width `44 px` **Theme Picker** button (world emblem + active name + count + `▾`) + **`[ ★ This World \| All ]`** segmented toggle (defaults to `This World` and syncs on world switch). Clicking Theme Picker opens an inline **2-column Visual Theme Popover** showing `All Themes` + all 10 worlds (`~260 px`, zero scrolling, preserving `data-testid="world-filter-<id>"`). In `All` mode, items render under Theme Section Subheaders with the **Current Stage World sorted first**. Upgrade `renderRecipeThumbnailSvg` (`src/app/ui/types.ts`) to support `tiered-stage`, clip `ridgeCrestProfile`/silhouettes, honor `stroke:'none'`, `opacity`, `shade`, `smooth`, and remove the 18-primitive cap. |
| **R11** | **Paper-Engineering Upgrade: `tiered-stage` & Tall Mixed-Tab `parallel-stage`** | Add first-class `primitive: 'tiered-stage'` compiling 1 `PlacedObject` into 2 rigidly coupled `ParallelStageMechanism` tiers (`id` + `${id}__upper`, unified via `ownerObjectId`) with exact `0° → 180°` parallelogram kinematics & `2·t` stack clearance. Add independent `frontTabPlacement` / `backTabPlacement` to `ParallelStageMechanism` so Tier 2 uses `'outward'` front tab on Tier 1's deck (`D1 >= D2 + 11.5 mm`) + `'inward'` back tab on `stage-base` (`H2 >= 14 mm`), achieving **`49.5–50.5 mm` solid 2-story height on 1-sheet** (`0°` reach `<= 58.5 mm <= 59.4 mm` on 250 gsm) and **`62–64 mm` on 2-sheet**, while keeping **all 10 Starters 1-sheet on BOTH A4 & US Letter** (`182 mm <= 190 mm`, `98 mm <= 101.4 mm`). Migrate 5 centerpieces → `tiered-stage`, 3 mid-stage props → `parallel-stage`, upgrade 3 tall props via mixed-tab `parallel-stage`, and add **5 new tall `tiered-stage` buildings** (preserving existing recipe IDs for seamless saved-world upgrades). |
| **R12** | **Clean Cut-Out Sheets + Separate Compact B&W Fold-Guide Sheet** | Add `FoldGuideStyle = 'clean' \| 'on-piece' \| 'margin-ticks'` with **`'clean'` as v1.1 default** for **BOTH** `'color'` and `'coloring-page'` (removing `shared.ts:630` override). Clean Cut-Out Sheets draw **zero** mountain/valley lines across artwork, retaining `0.50 mm` cut outlines, `45°`-hatched glue tabs/zones, subtle `0.22 mm` tab-boundary hinge lines on glue tabs only, circled tab badges `(1)..(N)` on tabs/zones, outside piece codes, 50 mm ruler, 3D preview, and strip cue *"Fold lines → See Fold-Guide Sheet"*. New pure-TS **`src/core/export/foldGuide.ts`** (`exportFoldGuidePdf`, `exportFoldGuideSvgPages`) generates a crisp **1-page monochrome B&W reference sheet** (`<= 12` pieces; auto-paginates if `< 0.35×`) with *"DO NOT CUT — FOLD & GLUE REFERENCE ONLY"* banner, R4 legend (`▲`/`▼`), hero `BASE` diagram (`~45–55%`), pure uncolored piece silhouettes with bold Mountain/Valley creases + inline `▲`/`▼` cues + hatched tabs/numbers, and `7.5–8.5 pt` assembly steps. Print Sheet & Classroom Batch Print offer independent Cut-Out vs. Fold-Guide downloads/copies, outputting contiguous `[Summary → Fold-Guides → Cut-Outs]` pages so teachers can print guides on 80 gsm B&W paper and cut-outs on 160 gsm. Cricut 96-DPI SVG always keeps solid score layers. |
| **R13** | **Full Storybook Art Overhaul** | Redraw **Tier A (10 critically unclear assets)** starting with `reef-kelp-forest` (3 wavy kelp ribbon stalks, holdfast coral rock, serrated leaf blades, air bladders, striped fish, bubbles, undulating crest), polish **Tier B** (3-tree layered conifer groves, forked-branch sakura/maple groves, true crescent moons, swallowtail banners, ribbed clams, cocoa booth, crystalline ice), and detail **Tier C (all 10 cross-bridges)** with tailored `topProfile` crests. Add shared pure-TS art builders to `src/catalog/primitives.ts`. Strict clean-cut & B&W coloring art hygiene (`stroke:'none'` + `opacity < 1` on all glows/shadows/blush so B&W omits them cleanly; CIE `L* >= 55`). |
| **R14** | **10-World Character Cast Expansion (+30 Standees → 50 Total)** | Expand every world from 2 → **5 iconic standees** (ordered **Core +2**, then **Bonus +1** per world; all 1-piece Scissors-Safe closed-base A-frame `26–30 × 30–34 × 14 mm`, `topBridgeWidthMm >= 12.2 mm`, `>= 6 mm` features, 0 interior cutouts, `#faf7f0` warm cream sticker halo protecting delicate horns/antlers/tusks/necks, full **front + back** `ArtPrimitive[]`, EN + DE names). All 10 Starter Scenes retain 2 default standees so the 1-sheet A4 & US Letter CI gate remains green. |

---

## 3. Detailed Technical Specifications

### 3.1 Core Kernel Contracts (`src/core/types.ts`, `model/`, `share/`, `snap/`, `verify/`, `unfold/`)

#### Additive TypeScript Interfaces (`src/core/types.ts`)
```ts
// 1. Fold Guide & Print Selection Literals (R12)
export type FoldGuideStyle = 'clean' | 'on-piece' | 'margin-ticks'; // v1.1 default: 'clean'
export type PrintSheetSelection = 'cutouts-only' | 'fold-guide-only' | 'combined';

// 2. Extended Primitive Kind (R11)
export type CatalogPrimitiveKind =
  | 'parallel-stage'
  | 'tiered-stage'
  | 'v-fold'
  | 'cross-bridge'
  | 'standee'
  | 'decal';

// 3. Continuous Non-Uniform Scaling on PlacedObject (R8 — backward compatible)
export interface PlacedObject {
  // ...existing fields unchanged...
  readonly scale: number;   // schema bounds widened to [0.5, 2.0]
  readonly scaleX?: number; // optional independent X width multiplier [0.5, 2.0]
  readonly scaleY?: number; // optional independent Y height multiplier [0.5, 2.0]
}

// 4. Independent Tabs & Composite Owner Mapping on Compiled Mechanisms (R11)
export interface ParallelStageMechanism {
  // ...existing fields unchanged...
  readonly ownerObjectId?: string;              // maps tiered upper/lower back to single PlacedObject
  readonly tierRole?: 'lower' | 'upper';
  readonly frontTabPlacement?: StageTabPlacement; // overrides tabPlacement for front hinge
  readonly backTabPlacement?: StageTabPlacement;  // overrides tabPlacement for back hinge
}

// 5. RecipeProfileSpec Additions (R11)
export type TieredStageProfileSpec = {
  readonly primitive: 'tiered-stage';
  readonly lower: {
    readonly heightRatio: number; // fraction of total heightMm for lower story (clamped so H1>=16, H2>=14)
    readonly ridgeWidthMm?: number;
    readonly riserLeftProfile?: readonly Vec2[];
    readonly riserRightProfile?: readonly Vec2[];
    readonly deckLeftProfile?: readonly Vec2[];
    readonly deckRightProfile?: readonly Vec2[];
    readonly artByPanel: {
      readonly 'stage-riser'?: readonly ArtPrimitive[];
      readonly 'stage-deck'?: readonly ArtPrimitive[];
    };
  };
  readonly upper: {
    readonly widthMm: number;      // clamped to [20, lowerWidthMm] in Play Mode
    readonly offsetXMm?: number;   // lateral center offset relative to lower (e.g. +12 mm windmill tower)
    readonly depthMm: number;      // default 8.0 mm (>= 6.0 and <= lowerDepthMm - 11.5)
    readonly ridgeWidthMm?: number;
    readonly riserLeftProfile?: readonly Vec2[];
    readonly riserRightProfile?: readonly Vec2[];
    readonly ridgeCrestProfile?: readonly Vec2[];
    readonly deckLeftProfile?: readonly Vec2[];
    readonly deckRightProfile?: readonly Vec2[];
    readonly artByPanel: {
      readonly 'stage-riser'?: readonly ArtPrimitive[];
      readonly 'stage-deck'?: readonly ArtPrimitive[];
    };
  };
};
// Plus optional `preferredTabPlacement?: { readonly front?: StageTabPlacement; readonly back?: StageTabPlacement }`
// on `RecipeProfileSpec['parallel-stage']`.

// 6. 60fps Drag Session & Continuous Safe Resize Bounds (R7, R8)
export interface DragPreviewResult {
  readonly valid: boolean;
  readonly snapped: boolean;
  readonly xMm: number;
  readonly zMm: number;
  readonly depthSlot?: 'near' | 'mid' | 'far' | number;
  readonly zone?: SnapZoneId;
  readonly deltaWorldMm: Vec3;
  readonly reason?: string;
}

export interface ResizeBoundsResult {
  readonly objectId: string;
  readonly kind: 'popup' | 'standee' | 'decal';
  readonly allowWidth: boolean;
  readonly allowHeight: boolean;
  readonly current: {
    readonly scale: number;
    readonly scaleX: number;
    readonly scaleY: number;
    readonly widthMm: number;
    readonly heightMm: number;
    readonly depthMm: number;
  };
  readonly safe: {
    readonly minScale: number; readonly maxScale: number;
    readonly minScaleX: number; readonly maxScaleX: number;
    readonly minScaleY: number; readonly maxScaleY: number;
    readonly minWidthMm: number; readonly maxWidthMm: number;
    readonly minHeightMm: number; readonly maxHeightMm: number;
  };
  readonly pro: {
    readonly minScale: number; readonly maxScale: number;
    readonly minScaleX: number; readonly maxScaleX: number;
    readonly minScaleY: number; readonly maxScaleY: number;
    readonly minWidthMm: number; readonly maxWidthMm: number;
    readonly minHeightMm: number; readonly maxHeightMm: number;
  };
  readonly limitReasons: {
    readonly maxHeight: 'fold-flat-edge' | 'stage-height' | 'recipe-max';
    readonly maxWidth: 'stage-edge' | 'neighbor-clearance' | 'recipe-max';
    readonly minSize: 'scissors-safe-tab' | 'scissors-safe-feature' | 'recipe-min';
  };
}
```

#### Exact Closed-Form Kinematics & 1-Sheet Packing Proof for `tiered-stage` (`R11`)
- **Lower Story (`id: obj.id`):** Anchored on `stage-base` at `f1 = D1` (front) and `b1 = H1` (back) with parallelogram links `Lr1 = H1`, `Ld1 = D1` (1 DOF rigid).
  - Front tab: `'inward'` if `D1 >= 13.5 + t`, else `'outward'`.
  - Back tab: `'inward'` on `s_B ∈ [H1 - 10, H1]` (always clear of spine for `H1 >= 14 mm`).
- **Upper Story (`id: "${obj.id}__upper"`, `parentMount: { parentId: obj.id, surface: 'stage-back-hinge' }`):**
  - Hinge origin at `pB1` with `uF2 = normalize(pA1 - pB1) ∥ uF` and `uB2 = uB(θ)`, opening angle `φ(θ) = θ`, explicit **`2·t`** thickness clearance.
  - Parallelogram links `Lr2 = H2 = b2`, `Ld2 = D2 = f2` (1 DOF rigid).
  - **Front Tab (Tab 3, glued onto Tier 1's `stage-deck`):** `'outward'` on `y_deck ∈ [D2, D2 + 10]` when `D2 < 13.5` and `D2 + 10 <= D1 - 1.5` (requires `D2 >= 6.0 mm` and `D1 >= D2 + 11.5 mm`; canonical `D1 = 20 mm, D2 = 8 mm` places Tab 3 cleanly on `[8, 18]` with `8 mm` hinge relief and `2 mm` front margin!).
  - **Back Tab (Tab 4, glued onto `stage-base` back at `s_B = H1 + H2`):** `'inward'` on `[H1 + H2 - 10, H1 + H2]`, guaranteeing `(H1 + H2 - 10) - H1 = H2 - 10 >= 4.0 mm > 3.0 mm` (R3) separation from Tier 1's Back Tab!
- **Closed `0°` & Open `180°` Invariants:**
  - `90°` Standing Height: `H_total = H1 + H2 + C2`.
  - `0°` Closed Flat Reach along `+Z`: `Z_max(0°) = max(D1 + H1, H1 + H2 + D2 + C2) <= halfDepth - edgeMargin - 2·t`.
    - On `classroom-1sheet` (`180 × 126 mm`, `zLimit = 59.4 mm` on 250 gsm / `59.6 mm` on 160 gsm): all nominal `tiered-stage` recipes keep `Z_max <= 58.5 mm <= 59.4 mm`!
    - On `standard` 2-Sheet (`220 × 150 mm`, `zLimit = 71.4 mm`): dragging the top resize handle smoothly stretches `H_total` to `62–64 mm`!
  - `180°` Open Flat: back reach `-(H1 + H2) >= -(halfDepth - edgeMargin)`, `Lr_k + Ld_k = f_k + b_k` → zero binding across `[0°, 180°]`.
- **Verified 1-Sheet Starter Packing on BOTH A4 (`190.0 × 235.4 mm`) & US Letter (`195.9 × 235.4 mm`):**
  - Stage Base (`180 × 126 mm`) + `8 mm` gap leaves `190.0 × 101.4 mm` (shared A4/Letter).
  - Bottom row: 2 A-frame standees horizontal (`88 × 26 mm` + `8 mm` + `88 × 26 mm` = `184 × 26 mm`) + `8 mm` vertical gap leaves **`190.0 × 67.4 mm`** for the upper pop-up row.
  - Upper row for *Storybook Castle* with 2-tier `castle-keep-vfold` + tall `castle-watchtower` + `castle-wall-gate`:
    - Lower Keep (`54 × 63 mm`: `10+20+23+10`) + Upper Keep (`28 × 52 mm`: `10+8+24+10`) + Watchtower (`32 × 67 mm`: `10+11+36+10`) + Courtyard Wall (`44 × 66 mm`)
    - Total width: `54 + 8 + 28 + 8 + 32 + 8 + 44 = 182.0 mm <= 190.0 mm`!
    - Max height: `67.0 mm <= 67.4 mm`!
    - **100% 1-Sheet on BOTH A4 and US Letter!**

#### Physical Bounds Rules in `computeSafeResizeBounds()` (`R8`)
- **Min Width (`minScaleX`):** `W >= 20 mm` (Play) / `12 mm` (Pro); tiered `W2 >= 20 mm` (Play) / `14 mm` (Pro); V-fold `wing >= 20 mm` (Play) / `14 mm` (Pro); `>= recipe.safeScaleRange[0]` (`>= 6 mm` feature floor; Pro `0.65`).
- **Min Height (`minScaleY`):** `H >= 16 mm`; tiered `H1 >= 15 mm & H2 >= 14 mm`; `>= recipe.safeScaleRange[0]`.
- **Max Width (`maxScaleX`):** Stage X margins `±(halfW - edgeMargin)` + 1D same-depth neighbor tab clearance (`>= 3.0 mm`) + aspect ratio guard (`scaleX / scaleY ∈ [0.65, 1.55]`).
- **Max Height (`maxScaleY`):** Exact `0°` fold-flat reach (`D + H + C <= zLimit` for parallel-stage; `H1 + H2 + D2 + C2 <= zLimit` for tiered-stage; `ridgeLen · sin(α + β) <= zLimit` for v-fold).
- **Standees & Decals:** `allowWidth = false, allowHeight = false` (uniform `scale` only, clamped to stage floor/front tabs & `[max(recipeMin, 0.78), 1.4]` Play / `[0.65, 1.6]` Pro).

---

### 3.2 60fps 3D Direct Manipulation, Resize Handles, Plaque & Palette UX (`R7`–`R10`)

- **Drag Bottlenecks Eliminated (`R7`):**
  1. Replace `setSelectedId()` full-scene rebuild with persistent `itemGroupsById` emissive + selection outline/handle toggle (`< 0.2 ms`).
  2. Record grab plane (`y = hitPoint.y` or `baseBack` for backdrop decals) + `grabOffsetMm` on `pointerdown` (zero roof-click teleport).
  3. Coalesce `pointermove` to `1×` per `requestAnimationFrame`: run `previewDrag(session, rawPosMm)` (`< 0.5 ms`), apply `stageMesh.setLiveDragTransform()` with `y + 0.8 mm` tactile lift + Sage Landing Pad Ghost (or lightweight floating quad for decals — zero `1536×1024` repaints), with **zero** `verifyScene`, `unfoldScene`, `buildAssemblyGuide`, `saveDocumentToStorage`, or `refreshAllUI` during move.
  4. Single atomic `commitDocument` on `pointerup` (1 Undo step + `playSnapPlace()` + 140 ms `pulsePlacement()`), or 140 ms ease-out spring-back + `playBumpWarning()` on invalid drop / `Escape`.
- **3D Resize Handle Rig (`src/app/scene/resizeRig.ts`, `R8`):**
  - Hidden during Build Guide, `angleDeg < 25°`, or active drag.
  - **Top-Right Corner Knob (Uniform `scale`):** Warm Marigold (`#e6a23c`) orb with `#fffdf7` cream halo & `#25292e` outline (`⤢`).
  - **Top-Center Knob (`scaleY` when `allowHeight`):** Sage (`#2e8b6f`) pill-orb `4 mm` above apex with dashed stem (`↕`).
  - **Right-Edge Mid Knob (`scaleX` when `allowWidth`):** Sage (`#2e8b6f`) pill-orb (`↔`).
  - Screen-space-compensated invisible hit spheres (`>= 44 CSS px`) tested at **Priority 0** in `orbit.ts` ahead of body drag & orbit.
  - Soft magnetic detent at `100%` (`|ratio - 1.0| < 0.035`), floating live `%` chip (`115%` in Play Mode; `48 × 52 mm` in Craft Pro; *"Max safe size"* / *"Maximale sichere Größe"* at limit), and Selection Pill **`−  100%  +`** stepper (`±10%`, tap `%` to reset to `100%`, `>= 44 px` touch targets).
- **1-Click 3D Plaque (`R9`):**
  - Move `.f-caption-editor` to the **TOP** of `Decor & Title` tab (above stamps).
  - Render clickable populated plaque (`hit.kind === 'caption'`) + non-printing dotted placeholder ghost when empty (`120 × 15 mm`, `opacity 0.34 → 0.85` on hover, `+ Add Title` / `+ Titel hinzufügen`, excluded from clean snapshots/Build Guide/exports).
  - Clicking jumps to `Build → Decor & Title`, pulses the card (`1.4s`), focuses + selects `titleInput`, and fixes German `titleDe`/`authorDe` sync (`palette.ts:920-926`).
- **Left Palette Theme Picker & Thumbnails (`R10`):**
  - Sticky header: `44 px` Theme Picker trigger (world emblem SVG + active name + count + `▾`) + `[ ★ This World | All ]` (defaults to `This World`, syncs when switching worlds).
  - Inline 2-column Visual Theme Popover showing `All Themes` + all 10 worlds (`~260 px`, zero horizontal scrollbar, retains `data-testid="world-filter-<id>"`).
  - `All` view groups cards under Theme Section Subheaders with the **Current Stage World sorted first**.
  - Upgrade `renderRecipeThumbnailSvg` (`src/app/ui/types.ts`) for `tiered-stage`, silhouette/crest clipping, `stroke:'none'`, `opacity`, `shade`, `smooth`, `#faf7f0` standee backdrop, and unlimited primitives.

---

### 3.3 Clean Cut-Out Sheets + Separate Compact B&W Fold-Guide Sheet (`R12`)

- **Clean Cut-Out Sheet (`FoldGuideStyle = 'clean'`, v1.1 default for BOTH `'color'` & `'coloring-page'`):**
  - Remove `shared.ts:630` override.
  - Draw **zero** mountain/valley lines crossing artwork on either Color or B&W Coloring-Page sheets.
  - Keep `0.50 mm` outer cut lines + ridge-crest slits, bare-white `45°`-hatched glue tabs/zones, subtle `0.22 mm` `#666666` tab-boundary hinge line along `tab.hingeSegment` ONLY (stops kids snipping off glue tabs without touching artwork), circled WinAnsi ASCII tab badges `(1)..(N)` on tabs/zones, outside piece codes (`P1a · Burgturm`), Book-Report `SceneCaption`, and Sheet 1 `24 mm` footer (50 mm ruler, paper/tools, 90° 3D thumbnail, Cut + Glue Tab key, concise glue order, and cue *"Fold lines → See Fold-Guide Sheet"* / *"Faltlinien → siehe Faltanleitung"*).
  - Craft Pro retains `Clean (Default)` | `Margin Ticks` | `On-Piece`; 96-DPI Cricut SVG ALWAYS retains solid un-dashed `#score-mountain` & `#score-valley` layers.
- **Separate Compact B&W Fold-Guide Sheet (`src/core/export/foldGuide.ts`):**
  - Pure-TS, 100% WinAnsi-safe, **always pure monochrome B&W** (zero color ink, photocopier-sharp, whiteboard-ready). Fits all pieces on **1 compact page** (`<= 12` pieces; auto-paginates only if scale `< 0.35×`).
  - **4-Zone Layout:**
    1. **Header (`~16 mm`):** `Fold-Guide · <Title>` / `Faltanleitung · <Title>`, paper spec (`160/250 gsm` + ruler-score cue on `250 gsm`), bold banner **"DO NOT CUT — FOLD & GLUE REFERENCE ONLY"** / **"NICHT AUSSCHNEIDEN — NUR FALT- & KLEBEANLEITUNG"**, optional grayscale 90° 3D thumbnail (`~28 × 16 mm`).
    2. **High-Contrast Vector Legend (`~11 mm`):** Cut Outline (`0.40 mm`), R4 Mountain Dash-Dot (`▲` *"Fold AWAY like a roof"* / *"Nach HINTEN — Bergfalte"*), Valley Short-Dash (`▼` *"Fold TOWARD you like a book"* / *"Nach VORN — Talfalte"*), `45°`-Hatched Glue Tab + `(1)` (*"Glue matching numbers"* / *"Gleiche Zahlen kleben"*).
    3. **Scaled Uncolored Piece Diagrams (`~65%` height):** Hero **`BASE`** box (`~45–55%` scale) showing center valley spine (`▼`) and legible numbered glue target zones `(1)..(N)` + 2-column grid cards for every `P*`/`C*` piece rendered as **pure white uncolored silhouettes** (zero artwork clutter!) with bold Mountain/Valley creases, inline vector `▲`/`▼` cues, hatched tabs, circled tab badges, piece code + title, and step badge (`Step 2`).
    4. **Assembly Steps (`~28–32 mm` bottom):** Readable `7.5–8.5 pt` numbered back-to-front steps from `buildAssemblyGuide()` + closing tip *"Test fold flat (0°) after each piece!"* / *"Nach jedem Teil kurz flach zuklappen (0°)!"*.
- **Print Sheet, Batch Print & Book Controls:**
  - **Print Sheet (`printView.ts`):** Preview toolbar (`All Sheets` | `Cut-Out Sheets (1:1)` | `B&W Fold-Guide (1 Sheet)`); two independent toggle rows (`Cut-Out Sheets` + `B&W Fold-Guide Sheet`) with inline quick `[ PDF ]` buttons, dynamic primary CTA wired to `ExportOptions.sheetSelection`, and `@media print` scoped to checked types. Top-bar Play Mode budget pill continues reporting per-student Cut-Out sheets (`1 Sheet · 19 min · Scissors-Safe ✓`), with breakdown popover noting `+ 1 shared B&W Fold-Guide`.
  - **Classroom Batch Print (`batchPrintModal.ts` + `batchPdf.ts`):**
    - Mode 1: Independent **`Cut-Out Copies (0–30, default 10, chips 10/20/25/30)`** + **`B&W Fold-Guide Copies (0–30, default 5, chips 0/1/5/10, hint: "1 per table or 0 for projector")`**, plus secondary `Download Fold-Guides Only` button.
    - Mode 2 (Student `.foldorio.json` bundle): Toggle **`Include 1 B&W Fold-Guide per unique student world`** (`includeFoldGuidePerEntry: true` default).
    - **Contiguous Page Order:** `[Teacher Summary Sheet] → [All B&W Fold-Guides] → [All Cut-Out Sheets]` with exact page ranges on the Summary Sheet so teachers can print guides on 80 gsm B&W paper and cut-outs on 160 gsm drawing paper!
  - **Book Mode (`bookPdf.ts`):** Clean spread cut-outs + optional compact B&W Fold-Guide section (`includeFoldGuide?: boolean`).

---

### 3.4 Architectural Redesign & New Tall Buildings Matrix (`R11`)

All dimensions strictly satisfy `classroom-1sheet` `0°` flat reach (`H1 + H2 + D2 + C2 <= 58.5 mm <= 59.4 mm` on 250 gsm), `D1 >= D2 + 11.5 mm`, R3 Scissors-Safe (`>= 6 mm` features, 0 interior cutouts), and preserve existing recipe IDs so saved worlds auto-upgrade:

#### A. 5 Architectural Centerpieces Migrated `v-fold → tiered-stage` (2-Story Vertical Architecture)
| Recipe ID (Preserved) | EN / DE Story Name | Lower (`W1×H1×D1`) | Upper (`W2×H2×D2`, `offsetX`, `C2`) | Standing H / `0°` Reach |
|---|---|---|---|---|
| `castle-keep-vfold` | **Grand Castle Keep** / *Großer Burgturm* | `54 × 23 × 20` (fortified gatehouse) | `28 × 24 × 8`, `offsetX=0`, `C2=3.5` (crenellated keep) | **`50.5 mm`** / `58.5 mm` |
| `autumn-barn-vfold` | **Red Barn & Windmill** / *Rote Scheune & Windmühle* | `54 × 22 × 20` (red gambrel barn) | `24 × 25 × 8`, **`offsetX=+12`**, `C2=3.0` (4-blade windmill) | **`50.0 mm`** / `58.0 mm` |
| `winter-chalet-vfold` | **Snowy Mountain Chalet** / *Schneechalet* | `54 × 22 × 20` (stone/timber lodge) | `30 × 24 × 8`, `offsetX=0`, `C2=3.5` (balcony & gable) | **`49.5 mm`** / `57.5 mm` |
| `spring-pagoda-vfold` | **Pagoda Pavilion** / *Gartenpagode* | `54 × 22 × 20` (shoji pavilion) | `28 × 24 × 8`, `offsetX=0`, `C2=3.5` (tiered eaves & spire) | **`49.5 mm`** / `57.5 mm` |
| `space-dome-vfold` | **Orbital Command Dome** / *Raumstation-Kuppel* | `54 × 22 × 20` (pressurized habitat) | `28 × 24 × 8`, `offsetX=0`, `C2=3.5` (observatory dome) | **`49.5 mm`** / `57.5 mm` |

#### B. 3 Mid-Stage Props Migrated `v-fold → parallel-stage`
- `autumn-pumpkin-cart`: `W=40, H=28, D=14` (flat wagon bed, spoked wheels, piled ribbed pumpkins, lantern).
- `spring-garden-gate`: `W=40, H=34, D=12` (mixed tabs; curved double-beam torii/garden gate, hanging lantern, sakura crest).
- `space-rover-vfold`: `W=42, H=30, D=14` (ribbed lunar hangar arch, 6-wheel rover inside, antenna crest).

#### C. 3 Tall Single-Tier Starter Props Upgraded via Mixed-Tab `parallel-stage` (`front:'outward', back:'inward'`)
- `castle-watchtower`: `W=32, H=36, D=11, C=5.5` (**`41.5 mm`** tall; unfolded `67.0 mm <= 67.4 mm` US Letter 1-sheet safe!).
- `ocean-lighthouse-stage`: `W=32, H=36, D=11, C=5.5` (**`41.5 mm`** tall; tapered striped lighthouse, gallery rail, glowing beacon; 1-sheet safe!).
- `space-rocket-stage`: `W=34, H=36, D=11, C=6.0` (**`42.0 mm`** tall; multi-stage rocket on gantry, pointed nosecone crest; 1-sheet safe!).
*(Retain `v-fold` where angular depth shines: `woodland-mountain-vfold`, `woodland-tent-vfold`, `arctic-glacier-vfold`, `arctic-cave-vfold`, `dino-volcano-vfold`, `dino-nest-vfold`, `ocean-cove-vfold`, `ocean-palm-vfold`, `reef-arch-vfold`, `reef-clam-vfold`, `winter-sled-hill`, plus all `mounted-child` toppers.)*

#### D. 5 NEW Tall Multi-Tier Architectural Recipes (`tiered-stage`, `50.5 mm` on 1-sheet / `62–64 mm` on 2-sheet)
| New Recipe ID | World | EN / DE Story Name | Lower (`W1×H1×D1`) | Upper (`W2×H2×D2`, `offsetX`, `C2`) |
|---|---|---|---|---|
| `castle-grand-spire` | `storybook-castle` | **Royal Bell Spire** / *Hoher Schlossturm* | `44 × 22 × 20` (vaulted gate hall) | `24 × 25 × 8`, `offsetX=0`, `C2=3.5` (clock & terracotta steeple) |
| `autumn-windmill-tower` | `autumn-meadow` | **Country Windmill Tower** / *Große Windmühle* | `42 × 22 × 20` (stone miller's base) | `24 × 25 × 8`, `offsetX=0`, `C2=3.5` (tapered mill & 4-blade sails) |
| `ocean-harbor-beacon` | `ocean-island` | **Harbor Lighthouse Keep** / *Hafen-Leuchtturm* | `46 × 20 × 20` (keeper's cottage) | `24 × 27 × 8`, `offsetX=+8`, `C2=3.5` (striped tower & light beams; `W2>=23` for crest span) |
| `winter-clock-tower` | `winter-village` | **Alpine Bell Tower** / *Winter-Glockenturm* | `42 × 22 × 20` (timber village hall) | `24 × 25 × 8`, `offsetX=0`, `C2=3.5` (snowy clock & bell steeple) |
| `space-launch-tower` | `space-station` | **Heavy Rocket & Gantry** / *Große Weltraumrakete* | `46 × 22 × 20` (launch bunker) | `24 × 25 × 8`, `offsetX=0`, `C2=3.5` (upper capsule & gantry ribs) |

---

### 3.5 Storybook Art Overhaul (`R13`) & +30 Character Standee Roster (`R14`)

#### Shared Pure-TS Art Helpers (`src/catalog/primitives.ts`)
Add reusable builders: `crescentMoonPolygon`, `mapleLeafPolygon`, `blossomFlowerPrimitives`, `fishPrimitives`, `kelpFrondRibbon`, `layeredCloudPrimitives`, `windmillSailPrimitives`, `steppedBattlementCrest`, `pagodaEaveCrest`, `pointedSpireCrest`.  
**Clean Cut-Out & B&W Art Hygiene:** Primary contours use `stroke:'major'`; fine textures use `stroke:'detail'`; every glow halo, cast shadow, and rosy cheek MUST use `stroke:'none'` + `opacity < 0.999` so B&W Coloring-Page skips them cleanly; all fills obey matte-gouache CIE `L* >= 55` and `0` interior cutouts.

#### Art Audit Redraw Priorities (`R13`)
- **Tier A — 10 Critical Full Redraws:** `reef-kelp-forest` (*3 wavy kelp ribbon stalks anchored in coral holdfast rock, serrated leaf blades, golden air bladders, unmistakable striped reef fish, bubbles, undulating kelp crest*), `reef-bubbles-fish`, `reef-anemone-mound`, `dino-ptero-cloud`, `space-sat-dish`, `autumn-leaves-owl`, `spring-lantern-butterflies`, `ocean-palm-vfold`, `ocean-wave-reef`, `dino-fern-grove`.
- **Tier B — Groves, Toppers & Props Polish:** `woodland-pine-grove` & `winter-spruce-grove` (staggered 3-tree conifer groves), `spring-blossom-grove` & `autumn-maple-grove` (forked branches + real 5-petal blossoms / 5-lobed maple leaves), `woodland-owl-sign`, `castle-moon-cloud`, `castle-banner-flag`, `ocean-sun-gulls`, `winter-snow-cloud`, `reef-clam-vfold`, `dino-nest-vfold`, `winter-sled-hill`, `arctic-floe-ridge`, `arctic-cave-vfold`.
- **Tier C — All 10 Cross-Bridges:** Tailored `topProfile` crests & world-matched railings/balusters/chains/bollards/gables.

#### +30 New Scissors-Safe A-Frame Standees (`R14` → 50 Total, 5 per World)
All `26–30 × 30–34 × 14 mm`, `topBridgeWidthMm >= 12.2 mm`, `floorFlapMm = 14 mm`, `>= 6 mm` features, 0 interior cutouts, warm cream `#faf7f0` protective sticker halo, full **front + back** `ArtPrimitive[]`. Ordered **Core +2**, then **Bonus +1** per world:

| World | Core +2 Standees (`id` · EN / *DE*) | Bonus +1 Standee (`id` · EN / *DE*) |
|---|---|---|
| **1. Storybook Castle** | `castle-princess-standee` (**Crown Princess** / *Märchenprinzessin*) · `castle-wizard-standee` (**Star Wizard** / *Sternenzauberer*) | `castle-unicorn-standee` (**Meadow Unicorn** / *Einhorn*) |
| **2. Woodland Camp** | `woodland-bear-standee` (**Berry Bear** / *Beerenbär*) · `woodland-deer-standee` (**Spotted Fawn** / *Rehkitz*) | `woodland-raccoon-standee` (**Lantern Raccoon** / *Waschbär*) |
| **3. Ocean Island** | `ocean-parrot-standee` (**Pirate Parrot** / *Piratenpapagei*) · `ocean-sailor-standee` (**First Mate** / *Matrosin*) | `ocean-dolphin-standee` (**Wave Dolphin** / *Delfin*) |
| **4. Space Station** | `space-alien-standee` (**Friendly Alien** / *Lieber Außerirdischer*) · `space-dog-standee` (**Astro Pup** / *Weltraumhund*) | `space-commander-standee` (**Mission Captain** / *Kommandant*) |
| **5. Dino Valley** | `dino-bronto-standee` (**Long-Neck Bronto** / *Langhals-Dino*) · `dino-stego-standee` (**Plate Stegosaurus** / *Stegosaurus*) | `dino-explorer-standee` (**Dino Explorer** / *Dino-Forscher*) |
| **6. Coral Reef** | `reef-diver-standee` (**Reef Diver** / *Tiefseetaucher*) · `reef-clownfish-standee` (**Clownfish Pair** / *Clownfisch-Paar*) | `reef-mermaid-standee` (**Coral Mermaid** / *Meerjungfrau*) |
| **7. Winter Village** | `winter-skater-standee` (**Ice Skater** / *Eisläuferin*) · `winter-reindeer-standee` (**Scarf Reindeer** / *Rentier*) | `winter-husky-standee` (**Snow Husky** / *Schlittenhund*) |
| **8. Arctic Cove** | `arctic-seal-standee` (**Happy Seal** / *Robbe*) · `arctic-explorer-standee` (**Polar Researcher** / *Polarforscherin*) | `arctic-narwhal-standee` (**Baby Narwhal** / *Narwal*) |
| **9. Spring Garden** | `spring-bunny-standee` (**Blossom Bunny** / *Frühlingshase*) · `spring-cat-standee` (**Lucky Calico Cat** / *Glückskatze*) | `spring-crane-standee` (**Garden Crane** / *Kranich*) |
| **10. Autumn Meadow** | `autumn-farmer-standee` (**Harvest Farmer** / *Bäuerin*) · `autumn-squirrel-standee` (**Acorn Squirrel** / *Eichhörnchen*) | `autumn-owl-standee` (**Barn Owl** / *Schleiereule*) |

---

## 4. Dependency-Ordered 4-Wave Execution Roadmap (Waves 9–12)

Each wave is independently shippable, maintains green `./dev check` (`eslint` + `tsc --noEmit` + Vitest `< 1s` + `vite build`) + Playwright E2E, and enforces zero overlapping write scopes across parallel workers.

```mermaid
flowchart LR
  W9["Wave 9: 60fps Drag, 3D Resize,\n1-Click Plaque & Palette UX\n(R7, R8, R9, R10)"]
  W10["Wave 10: tiered-stage Kernel,\nMixed Tabs & Architectural Overhaul\n(R11)"]
  W11["Wave 11: Clean Cut-Outs &\nCompact B&W Fold-Guide Export + UI\n(R12)"]
  W12["Wave 12: Storybook Art Redraw,\n+30 Standee Cast & v1.1.0 Release\n(R13, R14)"]
  W9 --> W10 --> W11 --> W12
```

| Wave | Scope & Decisions | Recommended Orchestration | Disjoint File Ownership Slices | Hard Verification Gates |
|---|---|---|---|---|
| **Wave 9** | **Feel, Speed & Studio UX** (`R7`, `R8`, `R9`, `R10`, Bugs B1/B2/B4) | **`/swarm`** (4 parallel slices: `core-drag-resize`, `scene-3d`, `studio-ui`, `i18n-qa` after a 1-step `types.ts` lock) | **A (`core-drag-resize`):** `src/core/types.ts`, `src/core/model/index.ts`, `src/core/share/index.ts`, `src/core/snap/index.ts`, `tests/core/*`<br>**B (`scene-3d`):** `src/app/scene/{stageMesh,resizeRig,overlays,orbit,textures,index,types}.ts`<br>**C (`studio-ui`):** `src/app/ui/{palette,selectionBar,types}.ts`, `src/app/main.ts`, `src/app/styles.css`<br>**D (`i18n-qa`):** `src/i18n/{types,en,de}.ts`, `tests/e2e/*` | `./dev check` green; `previewDrag` & `computeSafeResizeBounds` `< 0.5 ms` in Vitest; QR round-trip w/ `scaleX`/`scaleY`; E2E: drag move w/ zero console errors, 3D resize handle + `− 100% +` stepper + Undo, 1-click plaque jump (EN+DE), Theme Picker popover + screenshots of palette & resize handles. |
| **Wave 10** | **Paper-Engineering Engine & Tall Architecture** (`R11`) | **Math-first staged `/swarm`** (Stage 1: `core-tiered` lands kernel, `primitives.ts` crest/sail helpers & tests; Stage 2: parallel `catalog-arch-a`, `catalog-arch-b`, `scene-ui-sync`) — or **`/boost`** for single-threaded math rigor in Stage 1 | **Stage 1 (`core-tiered`):** `src/core/types.ts`, `src/core/snap/index.ts`, `src/core/verify/{tabs,index}.ts`, `src/core/unfold/{geometry,index}.ts`, `src/core/guide/index.ts`, `src/catalog/primitives.ts` (4 crest/sail helpers), `tests/core/*`<br>**Stage 2A (`catalog-arch-a`):** `src/catalog/{castle,autumn,winter}.ts`<br>**Stage 2B (`catalog-arch-b`):** `src/catalog/{spring,space,ocean,index,starters}.ts`<br>**Stage 2C (`scene-ui-sync`):** `src/app/scene/stageMesh.ts` (`ownerObjectId`), `src/app/ui/types.ts` (`tiered-stage` thumb), `tests/catalog/*`, `tests/e2e/*` | `./dev check` green; `tiered-stage` `0° → 180°` fold-flat & `160/250 gsm` tests pass w/ 0 errors; **Hard 1-Sheet CI Gate:** all 10 starters pack into **1 sheet on BOTH A4 & US Letter**; all 95 recipes Scissors-Safe; Playwright screenshots of 3D Castle Keep, Red Barn & Windmill, Pagoda, and 0° flat closure. |
| **Wave 11** | **Clean Cut-Out Sheets + Separate Compact B&W Fold-Guide Sheet** (`R12`, Bug B3) | **`/swarm`** (3 parallel slices after `ExportOptions` type lock: `core-export`, `print-ui`, `i18n-qa`) | **A (`core-export`):** `src/core/types.ts`, `src/core/model/index.ts`, `src/core/share/index.ts`, `src/core/export/{shared,foldGuide,pdf,svg,batchPdf,bookPdf,index}.ts`, `src/catalog/starters.ts` (`foldGuideStyle:'clean'`), `tests/export/*`<br>**B (`print-ui`):** `src/app/ui/{printView,batchPrintModal,craftPro,topBar}.ts`, `src/app/main.ts`, `src/app/styles.css`<br>**C (`i18n-qa`):** `src/i18n/{types,en,de}.ts`, `tests/e2e/*` | `./dev check` green; `'clean'` Color & B&W PDFs/SVGs contain **0 mountain/valley strokes over art**; Cricut 96-DPI SVG still has solid `#score-mountain`/`#score-valley`; Fold-Guide PDF is 100% WinAnsi monochrome B&W & 1 page for all starters; Batch PDF emits `[Summary → Fold-Guides → Cut-Outs]` with independent counts; E2E + screenshots of Print Sheet switcher & Fold-Guide SVG preview. |
| **Wave 12** | **Storybook Art Redraw, +30 Standee Cast & v1.1.0 Release** (`R13`, `R14`) | **`/swarm`** (4 parallel art/catalog slices with strictly disjoint world files + 1 release QA verifier) | **A (`art-primitives` first, then `worlds-1`):** `src/catalog/primitives.ts`, then `src/catalog/{reef,ocean,dino}.ts`<br>**B (`worlds-2`):** `src/catalog/{castle,woodland,winter}.ts`<br>**C (`worlds-3`):** `src/catalog/{space,arctic,spring,autumn}.ts`<br>**D (`release-qa`):** `src/catalog/index.ts`, `package.json` (`1.1.0`), `tests/catalog/*`, `tests/e2e/*` | `./dev check` green (`< 1s` Vitest); **all 125 catalog recipes** (90 + 5 tall buildings + 30 standees, 5 standees/world) pass `verifyScene()` with 0 errors on `160` & `250 gsm`, 0 cutouts, `scissorsSafe === 'scissors-safe'`; all 10 starters stay 1-sheet A4 & US Letter; full Playwright E2E + visual screenshots of `reef-kelp-forest`, new standees, and 3D worlds in Color & B&W. |

---

## 5. Ready-to-Paste Execution Prompts (Waves 9–12, Gemini 4 Neon High)

### Wave 9 Prompt — 60fps Drag, 3D Resize Handles, 1-Click Plaque & Palette UX

- **Recommended Orchestration:** `/swarm` — 4 parallel workers with strictly disjoint file ownership (`core-drag-resize`, `scene-3d`, `studio-ui`, `i18n-qa`) after `src/core/types.ts` contracts lock in Step 1. Clean separation between pure-TS core (`src/core/`), WebGL2 scene (`src/app/scene/`), and DOM UI (`src/app/ui/` + `src/i18n/`) avoids merge conflicts and maximizes parallelism.

```text
/swarm Implement **Foldorio v1.1 — Wave 9 (60fps Drag, Continuous 3D Resize, 1-Click 3D Plaque, Left Palette Theme Picker & Full-Fidelity Thumbnails)** strictly following `docs/V1_1_PLAN.md` (§2 R7–R10, §3.1, §3.2) and `AGENTS.md`.

Execution structure (strict zero file overlap):
1. First land `src/core/types.ts` additive contracts (`PlacedObject.scaleX/scaleY`, `DragPreviewResult`, `ResizeBoundsResult`, `ownerObjectId?`).
2. Then run 4 parallel workers:
   - `core-drag-resize`: `src/core/model/index.ts` (validate `scale`/`scaleX`/`scaleY` in `[0.5, 2.0]`), `src/core/share/index.ts` (compact `sx`/`sy` QR wire support), `src/core/snap/index.ts` (`createDragSession`, `previewDrag` <0.5ms, `computeSafeResizeBounds` <0.5ms w/ R3 safe & Craft Pro bounds, `compileScene` resolving `scaleX`/`scaleY`), + Vitest unit/perf tests in `tests/core/`.
   - `scene-3d`: `src/app/scene/{stageMesh,resizeRig,overlays,orbit,textures,index,types}.ts` — persistent `itemGroupsById` (zero full rebuild on select/drag), grab-plane + `grabOffsetMm` (fixes Bug B2), rAF-coalesced live drag transform + `y+0.8mm` lift + Sage Landing Pad Ghost + floating decal quad (zero 1536×1024 repaints), 3D Resize Handle Rig (Marigold corner uniform knob + Sage top/side knobs, >=44 CSS px screen-compensated hit spheres at Priority 0, 100% magnetic detent, live 60fps `group.scale`), and always-clickable 3D plaque + non-printing empty ghost placeholder (`hit.kind === 'caption'`).
   - `studio-ui`: `src/app/ui/{palette,selectionBar,types}.ts`, `src/app/main.ts`, `src/app/styles.css` — wire single atomic `commitDocument` on drag/resize release (1 Undo entry, 140ms spring-back on invalid/Escape), floating live `%` size chip, replace `S/M/L` with `− 100% +` stepper (`>=44px`, tap `%` to reset), move Title & Book-Report Plaque to TOP of `Decor & Title` with 1-click focus + text select + German `titleDe`/`authorDe` sync fix (Bug B4), build sticky Theme Picker + `[ ★ This World | All ]` (default `This World`, 2-col visual popover preserving `data-testid="world-filter-<id>"`, grouped `All` view with current world first), and upgrade `renderRecipeThumbnailSvg` (Bug B1: honor `stroke:'none'`, `opacity`, `shade`, `smooth`, `ridgeCrestProfile`, `#faf7f0` standee backdrop, remove 18-primitive cap).
   - `i18n-qa`: `src/i18n/{types,en,de}.ts` (bilingual EN+DE strings for resize limits, plaque prompt, theme picker) + Playwright E2E tests in `tests/e2e/`.

Non-negotiable invariants: `src/core/` 100% pure TS (zero Three.js/DOM/audio/network), WebGL2 only (port 5175), zero TTS, EN+DE complete.
Verification gate before finishing: run `./dev check` (0 lint/type/test/build errors, Vitest <1s), run `npm run e2e`, and capture/inspect Playwright screenshots of (1) selected object with 3D resize handles + `− 100% +` pill, (2) 1-click plaque editor focused, and (3) redesigned Left Palette theme picker + crisp thumbnails.
```

---

### Wave 10 Prompt — `tiered-stage` Paper-Engineering Kernel & Tall Architectural Overhaul

- **Recommended Orchestration:** **Staged `/swarm`** (Stage 1: single `core-tiered` specialist locks the exact-mm closed-form kinematics, verification, unfolding, and 1-sheet packing proof first; Stage 2: 3 parallel workers migrate catalog buildings & add the 5 new tall buildings with zero file overlap). *(Alternatively `/boost` if you prefer single-agent math focus for Stage 1 before fanning out.)*

```text
/swarm Implement **Foldorio v1.1 — Wave 10 (Paper-Engineering Upgrade: `tiered-stage` 2-Story Fold-Flat Primitive, Mixed-Tab Tall `parallel-stage`, Architectural Migrations & 5 New Tall Buildings)** strictly following `docs/V1_1_PLAN.md` (§2 R11, §3.1, §3.4) and `AGENTS.md`.

Staged execution (math-first, strict zero file overlap):
1. **Stage 1 (`core-tiered`):**
   - `src/core/types.ts`: add `'tiered-stage'` to `CatalogPrimitiveKind` & `RecipeProfileSpec`, `frontTabPlacement?`/`backTabPlacement?`/`tierRole?`/`ownerObjectId?` on `ParallelStageMechanism`, `preferredTabPlacement?` on `parallel-stage` profile spec.
   - `src/core/snap/index.ts`: compile `'tiered-stage'` into 2 coupled `ParallelStageMechanism` tiers (`obj.id` lower + `${obj.id}__upper` mounted on `stage-back-hinge` with `ownerObjectId: obj.id`), enforce mixed tabs (Tier 2 front `'outward'` on Deck 1 + back `'inward'` on `stage-base`), update `CachedProtoTier` to hold `protoMechs[]` for both tiers, update `computeSafeResizeBounds` for 2-tier `0°` flat reach (`H1+H2+D2+C2 <= halfDepth - margin - 2*t`).
   - `src/core/verify/{tabs,index}.ts`: resolve `frontTabPlacement`/`backTabPlacement` independently, verify Tier 2 back-tab separation (`H2 - tabDepth >= 3.0 mm` target / `2.0 mm` floor), map `invalidObjectIds` to `ownerObjectId ?? id`.
   - `src/core/unfold/{geometry,index}.ts` & `src/core/guide/index.ts`: independent front/back hinge crease kinds & slot normals, paired piece codes (`P1a`, `P1b`) and bilingual lower/upper labels in Glue-Order Strip & Build Guide.
   - `src/catalog/primitives.ts`: add `steppedBattlementCrest`, `pagodaEaveCrest`, `pointedSpireCrest`, `windmillSailPrimitives` so Stage 2 catalog workers import them cleanly with zero race.
   - Add thorough Vitest tests in `tests/core/` proving `0° -> 180°` fold-flat closure, `160` & `250 gsm` `2*t` clearances, zero 3D collisions, and mixed-tab clearance.
2. **Stage 2 (3 parallel workers after Stage 1 passes `./dev test`):**
   - `catalog-arch-a`: `src/catalog/{castle,autumn,winter}.ts` — migrate `castle-keep-vfold`, `autumn-barn-vfold` (w/ offset `+12 mm` Windmill Tower!), `winter-chalet-vfold` to `tiered-stage`; migrate `autumn-pumpkin-cart` to `parallel-stage`; upgrade `castle-watchtower` (`32×36×11`, `C=5.5`) via mixed-tab `parallel-stage`; add new `tiered-stage` `castle-grand-spire`, `autumn-windmill-tower`, `winter-clock-tower` (exact dimensions per `docs/V1_1_PLAN.md` §3.4).
   - `catalog-arch-b`: `src/catalog/{spring,space,ocean,index,starters}.ts` — migrate `spring-pagoda-vfold`, `space-dome-vfold` to `tiered-stage`; migrate `spring-garden-gate`, `space-rover-vfold` to `parallel-stage`; upgrade `ocean-lighthouse-stage` (`32×36×11`, `C=5.5`) & `space-rocket-stage` (`34×36×11`, `C=6.0`) via mixed-tab `parallel-stage`; add new `tiered-stage` `ocean-harbor-beacon` (`W2=24, offsetX=+8`) & `space-launch-tower`; export all 5 new recipes in `src/catalog/index.ts` and verify starters.
   - `scene-ui-sync`: `src/app/scene/stageMesh.ts` (group `tiered-stage` lower+upper under single `ownerObjectId` entry), `src/app/ui/types.ts` (full `tiered-stage` thumbnail rendering in `renderRecipeThumbnailSvg`), `tests/catalog/` & `tests/e2e/` (verify all 10 starters pack into **1 single sheet on BOTH A4 & US Letter** and all 95 items pass `verifyScene` on `160` & `250 gsm`).

Verification gate: `./dev check` green (Vitest <1s, 1-sheet A4 & Letter CI gate 100% pass), `npm run e2e` green, and capture/inspect Playwright 3D screenshots of *Grand Castle Keep*, *Red Barn & Windmill*, *Pagoda Pavilion*, and *Royal Bell Spire* at `90°` and `0°` closed flat.
```

---

### Wave 11 Prompt — Clean Cut-Out Sheets + Separate Compact B&W Fold-Guide Sheet & Teacher Print UI

- **Recommended Orchestration:** `/swarm` — 3 parallel workers (`core-export`, `print-ui`, `i18n-qa`) after locking `FoldGuideStyle`/`ExportOptions`/`ClassroomBatchOptions` in `src/core/types.ts`. Clean boundary between pure-TS PDF/SVG exporters and Print Sheet / Batch Print DOM UI.

```text
/swarm Implement **Foldorio v1.1 — Wave 11 (Clean Cut-Out Sheets without Fold Lines on Art + Separate Compact B&W Fold-Guide Sheet + Independent Teacher Print & Batch Print Controls)** strictly following `docs/V1_1_PLAN.md` (§2 R12, §3.3) and `AGENTS.md`.

Execution structure (strict zero file overlap):
1. First lock `src/core/types.ts` (`FoldGuideStyle = 'clean' | 'on-piece' | 'margin-ticks'`, `PrintSheetSelection`, `ExportOptions`, `BookExportOptions`, `ClassroomBatchOptions` additions).
2. Then run 3 parallel workers:
   - `core-export`:
     - `src/core/model/index.ts`, `src/core/share/index.ts`, `src/catalog/starters.ts`: make `foldGuideStyle: 'clean'` the v1.1 default and encode/validate it cleanly.
     - `src/core/export/shared.ts`: remove line-630 override forcing `'coloring-page'` to `'on-piece'` (Bug B3); add bilingual Fold-Guide copy (100% WinAnsi EN+DE).
     - `src/core/export/pdf.ts` & `src/core/export/svg.ts`: in `'clean'` mode (BOTH Color & B&W Coloring-Page), emit **zero** mountain/valley lines across artwork; draw subtle `0.22 mm` `#666666` tab-boundary hinge lines along `tab.hingeSegment` ONLY; keep `0.50 mm` cut outlines, `45°`-hatched glue tabs/zones, circled tab badges, outside piece codes, 50 mm ruler, 3D thumbnail, and strip note *"Fold lines -> See Fold-Guide Sheet"*. Preserve solid un-dashed score layers in 96-DPI Cricut SVG! Wire `sheetSelection: 'cutouts-only' | 'fold-guide-only' | 'combined'` and `cutoutCopies` / `foldGuideCopies`.
     - NEW `src/core/export/foldGuide.ts`: implement `exportFoldGuidePdf` & `exportFoldGuideSvgPages` (100% pure TS, WinAnsi-safe, pure monochrome B&W, 1 compact page for <=12 pieces, auto-paginates if scale <0.35x): header + *"DO NOT CUT - FOLD & GLUE REFERENCE ONLY"* banner + optional grayscale 3D thumbnail + R4 legend (`▲`/`▼`) + hero `BASE` diagram (~45–55% scale) + uncolored white piece silhouette cards with bold Mountain/Valley creases, inline `▲`/`▼` cues, hatched tabs, circled tab badges, piece codes & step badges + `7.5–8.5 pt` assembly steps from `buildAssemblyGuide()`.
     - `src/core/export/batchPdf.ts` & `src/core/export/bookPdf.ts`: add `foldGuideCopies` (Mode 1, 0–30), `includeFoldGuidePerEntry` (Mode 2), contiguous `[Summary -> Fold-Guides -> Cut-Outs]` page ordering with page ranges on Summary Sheet, and optional Fold-Guide in Book PDF; export from `src/core/export/index.ts`.
     - Add Vitest export tests in `tests/export/` asserting 0 fold lines on clean art, intact Cricut score layers, 1-page WinAnsi B&W Fold-Guide, and contiguous Batch PDF ordering.
   - `print-ui`: `src/app/ui/{printView,batchPrintModal,craftPro,topBar}.ts`, `src/app/main.ts`, `src/app/styles.css` — add Print Sheet preview switcher (`All Sheets` | `Cut-Out Sheets (1:1)` | `B&W Fold-Guide (1 Sheet)`), independent `Cut-Out Sheets` & `B&W Fold-Guide Sheet` toggle rows (`>=44px`) with inline `[ PDF ]` buttons + dynamic primary Download/Print CTA + scoped `@media print` + optional `includeFoldGuide` checkbox in `printView.ts`'s Book Mode card alongside `bookIncludeCoverSheet`; add `+ 1 shared B&W Fold-Guide` note inside `topBar.ts`'s budget popover; update Craft Pro fold guide selector (`Clean (Default)` | `Margin Ticks` | `On-Piece`); upgrade Classroom Batch Print Mode 1 (`Cut-Out Copies 0–30` + `B&W Fold-Guide Copies 0–30` w/ quick chips & `Download Fold-Guides Only`) and Mode 2 (`Include 1 B&W Fold-Guide per unique student world`).
   - `i18n-qa`: `src/i18n/{types,en,de}.ts` (natural idiomatic EN+DE craft copy: *Ausschneidebogen*, *S/W Faltanleitung*, *Nicht ausschneiden*) + Playwright E2E tests in `tests/e2e/`.

Verification gate: `./dev check` green (Vitest <1s, `src/core/` purity intact), `npm run e2e` green, and capture/inspect Playwright screenshots of (1) Clean Cut-Out SVG preview (confirming zero fold lines over art in both Color & B&W), (2) Compact B&W Fold-Guide SVG preview, and (3) Classroom Batch Print modal with independent Cut-Out & Fold-Guide copy controls.
```

---

### Wave 12 Prompt — Full Storybook Art Overhaul, +30 Standee Cast & v1.1.0 Release Polish

- **Recommended Orchestration:** `/swarm` — Stage 1 adds shared pure-TS art primitives in `src/catalog/primitives.ts`; Stage 2 runs 3 parallel world-art workers (`worlds-ocean-reef-dino`, `worlds-castle-woodland-winter`, `worlds-space-arctic-spring-autumn`) over strictly disjoint `src/catalog/*.ts` files, followed by `release-qa` wiring `src/catalog/index.ts`, bumping `package.json` to `1.1.0`, and running full release verification.

```text
/swarm Implement **Foldorio v1.1 — Wave 12 (Full Storybook Art Overhaul, +30 Scissors-Safe Standee Character Cast & v1.1.0 Release)** strictly following `docs/V1_1_PLAN.md` (§2 R13–R14, §3.5) and `AGENTS.md`.

Staged parallel execution (strict zero file overlap):
1. **Stage 1 (`art-primitives`):** Add reusable pure-TS scissors-safe art builders to `src/catalog/primitives.ts`: `crescentMoonPolygon`, `mapleLeafPolygon`, `blossomFlowerPrimitives`, `fishPrimitives`, `kelpFrondRibbon`, `layeredCloudPrimitives` (plus any shared helpers needed for standees & bridges). Enforce R3 (`>=6 mm` features, 0 interior cutouts, CIE `L* >= 55`, `stroke:'none'` + `opacity < 0.999` on all glows/shadows/blush so B&W Coloring-Page skips them cleanly).
2. **Stage 2 (3 parallel world-art workers across disjoint files):**
   - `worlds-ocean-reef-dino`: `src/catalog/{reef,ocean,dino}.ts`
     - Tier A full redraws: `reef-kelp-forest` (3 wavy kelp stalks, holdfast coral rock, serrated leaf blades, golden air bladders, unmistakable striped fish, bubbles, undulating crest), `reef-bubbles-fish`, `reef-anemone-mound`, `ocean-palm-vfold`, `ocean-wave-reef`, `dino-ptero-cloud`, `dino-fern-grove`.
     - Tier B/C polish: `reef-clam-vfold`, `dino-nest-vfold`, `ocean-sun-gulls`, + all 3 cross-bridges.
     - Add +9 Scissors-Safe closed-base A-frame standees (front + back art, `26–30×30–34×14 mm`, `topBridge >= 12.2 mm`, `#faf7f0` halo): Reef (`reef-diver-standee`, `reef-clownfish-standee`, `reef-mermaid-standee`), Ocean (`ocean-parrot-standee`, `ocean-sailor-standee`, `ocean-dolphin-standee`), Dino (`dino-bronto-standee`, `dino-stego-standee`, `dino-explorer-standee`).
   - `worlds-castle-woodland-winter`: `src/catalog/{castle,woodland,winter}.ts`
     - Tier B/C polish: `woodland-pine-grove` & `winter-spruce-grove` (3-tree layered conifer groves), `woodland-owl-sign`, `castle-moon-cloud`, `castle-banner-flag`, `winter-snow-cloud`, `winter-sled-hill`, + all 3 cross-bridges.
     - Add +9 Scissors-Safe standees: Castle (`castle-princess-standee`, `castle-wizard-standee`, `castle-unicorn-standee`), Woodland (`woodland-bear-standee`, `woodland-deer-standee`, `woodland-raccoon-standee`), Winter (`winter-skater-standee`, `winter-reindeer-standee`, `winter-husky-standee`).
   - `worlds-space-arctic-spring-autumn`: `src/catalog/{space,arctic,spring,autumn}.ts`
     - Tier A full redraws: `space-sat-dish`, `autumn-leaves-owl`, `spring-lantern-butterflies`.
     - Tier B/C polish: `spring-blossom-grove` & `autumn-maple-grove` (forked branches + real blossoms/maple leaves), `arctic-floe-ridge`, `arctic-cave-vfold`, + all 4 cross-bridges.
     - Add +12 Scissors-Safe standees: Space (`space-alien-standee`, `space-dog-standee`, `space-commander-standee`), Arctic (`arctic-seal-standee`, `arctic-explorer-standee`, `arctic-narwhal-standee`), Spring (`spring-bunny-standee`, `spring-cat-standee`, `spring-crane-standee`), Autumn (`autumn-farmer-standee`, `autumn-squirrel-standee`, `autumn-owl-standee`).
3. **Stage 3 (`release-qa`):**
   - Register all 30 new standees in `src/catalog/index.ts` (verifying 5 standees per world = 50 total, 125 catalog recipes total; keep all 10 Starters at 2 default standees for the 1-sheet CI gate).
   - Bump `package.json` `"version"` to `"1.1.0"`.
   - Expand `tests/catalog/` to assert all 125 recipes pass `verifyScene()` with 0 errors on `160` & `250 gsm`, 0 interior cutouts, `scissorsSafe === 'scissors-safe'`, front+back decals on all 50 standees, and 1-sheet A4 & US Letter packing across all 10 starters.

Final v1.1.0 Release Gate: run `./dev check` (0 lint/type/test/build errors, Vitest <1s), run full `npm run e2e`, and capture/inspect Playwright screenshots of (1) redesigned *Swaying Kelp Forest* in 3D + palette thumbnail + B&W print, (2) expanded 5-character *Characters* palette view, and (3) flagship upgraded *Storybook Castle* & *Autumn Harvest Meadow* worlds.
```
