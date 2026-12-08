# Foldorio v1 — Master Engineering & Design Blueprint

> **Status:** Committee-Reconciled (`R1`–`R6` unanimous across `classroom-ux`, `core-architect`, `art-stage-director`, `craft-critic`) — Ready for User Sign-Off & Wave 1 Build Swarm  
> **Licenses:** App `GPL-3.0-or-later` · Pure Core Kernel (`src/core/`) `MIT` · Modular Catalog (`src/catalog/`) & User Exports `CC0-1.0`

---

## 1. Product Vision, Principles & Non-Goals

**Foldorio** is *"Tinkercad for Printable Paper Pop-Up Worlds"* — a 100% free, open-source, offline-first sunlit 3D pop-up scene & paper playset builder for kids (ages 6–11), parents, elementary teachers, and makers.

### Core Principles
1. **Play-First, Pro-Ready:** Default UI is a calm, touch/iPad-friendly **2-tab Playset Builder** (`Build World` | `Print Sheet`) using story vocabulary (*Grand Castle Keep*, *Layered Pine Grove*, *Brave Knight*) with zero engineering jargon. Exact-millimeter mechanism parameters, fold/tab overlays, and 96-DPI Cricut SVG export stay neatly tucked inside a collapsed **Craft Pro** drawer.
2. **True 1-Sheet Classroom Playsets:** Every Starter World builds on real classroom supplies (blunt kid scissors, 20 mm glue sticks, `160 gsm` drawing paper, monochrome school copiers) and fits honestly on **1 single sheet** of **both A4 and US Letter** in ~18–22 minutes (leaving room inside a 35–45 min class period for coloring and cleanup).
3. **Exact-Millimeter Closed-Form Paper Engineering:** `src/core/` is 100% pure TypeScript (`MIT`, zero Three.js/DOM/audio/network), computing exact `mm` coordinates, degrees in public APIs, explicit paper thickness (`160 gsm / 0.20 mm` and `250 gsm / 0.30 mm`), and guaranteed `0° → 180°` fold-flat kinematics.
4. **WebGL2 Only & Zero-Cost Offline PWA:** Always `THREE.WebGLRenderer` (WebGL2, never WebGPU) on fixed dev port `5175`. Zero cloud accounts, zero telemetry, zero remote fonts/CDNs — GDPR/DSGVO-safe out of the box.
5. **Bilingual EN + DE from Day One:** Idiomatic craft vocabulary in `src/i18n/en.ts` and `src/i18n/de.ts` (*Bergfalte*, *Talfalte*, *Klebelasche*, *Aufstellfigur*, *Ausmal-Druck*, *Druckbogen*).
6. **Strict Zero Human Voice / Zero TTS:** Never use `speechSynthesis`, `SpeechSynthesisUtterance`, or recorded speech. Feedback uses tactile 3D motion, snap-ghosts, coral collision halos, and subtle muteable procedural WebAudio paper SFX (`src/audio/`).

### Explicit Non-Goals (Hard Scope Guardrails)
- **No greeting cards** (no envelope presets, belly-band sleeves, gift tags, or stationery greeting framing).
- **No cardboard automata** (no cams, cranks, bamboo skewers, or cereal-box gearboxes).
- **No top-level Build Guide tab** — replaced by Sheet 1's compact `24 mm` numbered Glue-Order & Material Strip directly on the printed sheet.
- **No arbitrary freeform mesh origami** — every pop-up object compiles deterministically to closed-form parametric primitives (`parallel-stage`, `v-fold`, `cross-bridge`, `mounted-child`, `decal`, `standee`).

---

## 2. Committee Reconciliation Summary (`R1`–`R6`)

All cross-discipline conflicts discovered during Round 1 were resolved quantitatively in Round 2:

| ID | Topic | Locked Wave 1 Decision |
|---|---|---|
| **R1** | Stage Size, Margins, Ruler & 1-Sheet Proof | Default **`classroom-1sheet` (`180 × 126 mm`)**; optional **`standard` (`220 × 150 mm`, 2-Sheet Diorama)**. Default `10.0 mm` outer margin (`12.0 mm` text/tick inset; `12.0 mm` copier-safe toggle in Craft Pro), `8.0 mm` inter-piece gap (`5.0 mm` clear after `1.5 mm` color bleed), `24.0 mm` Sheet 1 strip, `14.0 mm` Sheet 2+ footer, **`50 mm`** calibration ruler. Hard Vitest CI gate: all 3 Starter Scenes pack into `1` sheet on **both A4 and US Letter**. |
| **R2** | Standee Standard | **One-piece closed-base A-frame standees ONLY** (`14 mm` floor flap + `H` front + `>= 12 mm` top mountain bridge + `H` back + `10 mm` beveled closing glue tab; `~30°` tip resistance on both `160` & `250 gsm`). **`slotted-base` dropped completely** from Wave 1 kinematics, unfold, verify, and UI (`baseKind: 'a-frame'` kept as extensible literal). |
| **R3** | Scissors-Safe Floors & Catalog Fixes | Locked single constants: `minFeatureMm >= 6.0` (*Scissors-Safe*) / `4.0` floor, `tabDepthMm = 10.0` default (`8.0` tricky, `6.0` Craft Pro floor), `tabHingeMinMm >= 20.0` (`14.0` tricky), `minConcaveOpeningMm >= 8.0` & `>= 60°`, `ridgeBridgeMinMm >= 14.0` & `>= 50%` width (`12.0` floor), unbraced crest `<= 22.0 mm`, tab/spine separation `>= 3.0 mm` (`2.0 mm` floor), `0` interior cutouts in Wave 1 catalog. All 4 `mounted-child` items redesigned as compact mounted `v-fold` toppers (`W=28–34, D=16`); bridges raised to `H=22 mm`; floor decals made stage-parametric; Starter 1 swaps `castle-banner-flag` for `castle-wall-gate`. |
| **R4** | B&W Coloring-Page & Color Line Hierarchy | Identical photocopier-proof dash semantics in Color & B&W: Outer Cut solid `0.50 mm`, Interior Coloring Art `0.30 mm` (`<= 0.38 mm` major), Mountain Fold Dash-Dot `[5.0, 1.8, 1.2, 1.8] mm` (`0.32 mm`), Valley Fold Short Even Dash `[2.2, 2.2] mm` (`0.32 mm`), `45°` vector-clipped diagonal glue-tab hatch (`0.18 mm`, `2.5 mm` pitch), `100% #FFFFFF` B&W fills, `L* >= 55` & `< 15%` dark accent Color Mode anti-curl cap. **100% WinAnsi PDF-safe:** tab badges use vector circles + ASCII `1, 2, 3`, and legend `▲`/`▼` cues are vector triangles (zero out-of-range Unicode). Cricut 96-DPI SVG uses solid un-dashed score paths. |
| **R5** | Unified Print Budget Formula | Single pure function `computePrintBudget()` in `src/core/verify/verify.ts` driving the live pill (`Sheets · Minutes · Scissors-Safe`) with exact packer sheet count, polygon-derived `concaveNotchCount`, and R3 thresholds (`<= 22` / `23–35` / `> 35 min`). |
| **R6** | Recipe DSL ↔ Core IR, `SceneCaption`, Defaults | `src/catalog/` recipes emit pure **panel-local `RecipeProfileSpec` + `ArtPrimitive[]`** (never pre-baked glue tabs or flat nets); `src/core/solver/snapZones.ts` compiles everything through a single source of truth. `SceneCaption` locked to 2 WinAnsi lines (`title <= 32`, `author <= 28`, `front-apron` default `120 × 16 mm` | `backdrop-header`, `ribbon` | `minimal`). Defaults: `school-160`, `classroom-1sheet`, `defaultAngleDeg: 90°`, standee glide-to-tray below `45°`. |

---

## 3. Classroom UX, 2-Tab Workflow & Craft Pro Boundary

### Top Bar & Responsive Layout (`>= 44×44 px` Touch Targets Everywhere)
- **Single Calm Top Row:**
  - **Left:** Foldorio wordmark + **Worlds** switcher (3 Starter Worlds + *Blank Stage* + Save/Open `.foldorio.json`).
  - **Center:** 2-Tab Segmented Control: **`Build World`** (*Welt bauen*) | **`Print Sheet`** (*Druckbogen*).
  - **Right:** **Live Print Budget Pill** (e.g., `1 Sheet · 19 min · Scissors-Safe ✓` / `1 Bogen · 19 Min. · Scheren-sicher ✓`, clickable for breakdown popover) · **Undo / Redo** · **Paper SFX Mute** · **`EN | DE`** instant toggle (auto-detected & persisted) · **Craft Pro** wrench pill (always collapsed on first load).
- **First-Load 0-to-Joy (`< 5 s`, Zero Login, Zero Blocking Modal):**
  - Loads live *Storybook Castle* (*Märchenburg*) at `90°` on the sunlit birch craft table with a subtle dismissible nudge on the fold slider (*"Pull to fold flat!"* / *"Zum Zuklappen ziehen!"*).
  - Switching starter worlds is 1-tap and Undo-safe. Continuous `localStorage` autosave protects student work across iPad browser reloads.
- **Responsive Breakpoints (`touch-action: none` on 3D canvas & drag handles):**
  - **Landscape iPad (`>= 900 px`) & Laptop:** Collapsible left **Story Palette** (`280 px`, 4 tabs: `Worlds` / `Buildings & Props` / `Characters` / `Decor & Title`), central WebGL2 stage, floating bottom-center **Fold Playtest Bar** (`0°` Closed Flat ↔ `90°` Play Stage ↔ `180°` Open Flat + 3 detent chips + 1-tap **Fold Test** `90° → 0° → 90°` sweep).
  - **Portrait iPad (`< 900 px`):** Top 60% 3D stage + Fold Bar; bottom 40% horizontal Story Palette drawer.
  - **Stage Size Toggle in `Worlds` Tab:** Friendly 2-option story toggle: **1-Sheet Playset** (`180 × 126 mm`) vs. **2-Sheet Diorama** (`220 × 150 mm`) — visible in Play Mode without jargon.

### Placement, Selection & Zero-Jargon Feedback
- **Dual Placement (Tap + Drag):** Both **Drag-and-Drop** onto illuminated snap zones AND **Tap-to-Pick + Tap-Zone-to-Place** (essential for 6–7yo motor skills and iPads without fighting 3D orbit).
- **Play-Mode Selection Pill:** 5–6 curated craft-paper **Color Swatches**, safe **`S / M / L`** scale (per-recipe clamped around `0.85 / 1.0 / 1.15` so `S` never breaks `Scissors-Safe`), **Flip**, **Duplicate**, **Delete**.
- **Collision Feedback:** Pulsing warm coral rim halo (`#df5545`) + gentle `±2 mm` wobble + subtle bump SFX + 1-line kid hint (*"Needs more room to fold flat!"* / *"Braucht mehr Platz zum Zuklappen!"*) + 1-tap **Auto-Tidy** (*Aufräumen*).
- **Boundary Toasts:** Non-blocking `4 s` toast (with `Undo`) only when crossing `1 → 2 Sheets` or `Scissors-Safe → Tricky Cuts`.

### `Print Sheet` Tab & Book-Report Caption Plaque (`SceneCaption`)
- **Layout:** Left/Center (70%) true-scale paginated 1:1 SVG sheet preview; Right (30%) equal side-by-side **Print Style** cards (**`Color Print`** default | **`Coloring Page (B&W)`** 1-tap classroom switch), **Paper Size** (`A4` for metric/DE, `US Letter` for `en-US`/`en-CA`), **Paper Weight** (`160 gsm` default | `250 gsm`), Print Budget + required desk tools, and primary **`Download Printable PDF`** / **`Print Now`** actions.
- **Book-Report / *Lesekiste* `SceneCaption`:**
  - Printed directly onto the Stage Base (**0 extra cuts, 0 glue tabs, 0 min**).
  - **2 WinAnsi EN+DE lines:** `title` (max `32` chars, e.g. *"Die Schatzinsel"*) + `author` (max `28` chars, placeholder *"Author, class, or caption"* / *"Name, Klasse oder Untertitel"*, e.g. *"von Mia · Klasse 3b"*). Empty fields omit the plaque cleanly.
  - **2 placements:** `front-apron` (default `120 × 16 mm` centered ribbon along front floor edge, clear of decals & glue pads) or `backdrop-header` (`130 × 16 mm` top of backdrop wall).
  - **2 styles:** `ribbon` (warm cream parchment frame in Color / crisp white `0.35 mm` outline frame in B&W) or `minimal` (clean typography only).

### Sheet 1 Compact Glue-Order & Material Strip (`24 mm` Bottom Band)
Replaces a top-level Build Guide tab with 3 scannable blocks outside all cutlines on Sheet 1:
1. **Meta & Tools (~30%):** Scene Title · Paper spec (`A4 · 160 g/m²`) · **`50 mm` actual-size verification ruler** (`100% Actual Size / 100% Originalgröße`) · Tool icons (Scissors · Glue Stick · Ruler scoring cue on `250 gsm` · Markers in B&W).
2. **Vector Line Key (~30%):** Exact samples for Solid Cut, Dash-Dot Mountain (`▲` vector triangle), Short-Dash Valley (`▼` vector triangle), and `45°`-Hatched Glue Tab.
3. **Back-to-Front Glue Order (~40%):** Deterministic 4–5 step topological strip (e.g., `1. Fold Stage → 2. Glue [1-2] Castle Keep → 3. Glue [3-4] Watchtower → 4. Glue [5-6] Courtyard Wall → 5. Fold Standees: Knight, Dragon`).

### Strict Play-Mode vs. Collapsed `Craft Pro` Boundary
| Always Visible (Play Mode) | Strictly Inside Collapsed `Craft Pro` Drawer |
|---|---|
| `Build World` \| `Print Sheet` tabs, Story Palette, `Worlds` + 1-Sheet/2-Sheet toggle | Exact-mm & degree numeric controls (`widthMm`, `frontOffsetMm`, `backOffsetMm`, `riserLengthMm`, `deckLengthMm`, `frontAngleDeg`, `ridgeLengthMm`) |
| `0° → 180°` fold slider + `0° / 90° / 180°` detents + Fold Test | Primitive type badge & `tabPlacement` (`inward`/`outward`) override |
| Color swatches, safe `S / M / L`, Flip, Duplicate, Delete, `SceneCaption` | Wider scale `[0.65, 1.35]`, 3D debug overlays (**Glue Tabs**, **Fold Lines**, **Fold-Flat Clearance Boxes**, subtle `10 mm` cutting-mat grid, **Inspect Back** orbit unlock) |
| Color vs. B&W Coloring-Page PDF, `A4`/`Letter`, `160`/`250 gsm`, `.foldorio.json` Save/Open | **`96-DPI Cricut / Plotter SVG`** (+ multi-sheet PKZIP), `'margin-ticks'` fold guide toggle, `12 mm` copier-safe margin toggle, raw JSON inspector, 1-click *Snap Safe* clamp |

---

## 4. Physical Craft, Print & Export Standards

### Canonical Scissors-Safe Geometry & Glue-Tab Constants (`src/core/`)

| Constant | **Scissors-Safe (Wave 1 Default)** | **Tricky Cuts (Amber)** | **Craft Pro Hard Floor** | Physical Rationale |
|---|---|---|---|---|
| `MIN_FEATURE_WIDTH_MM` | **`>= 6.0 mm`** | `4.0–6.0 mm` | `>= 4.0 mm` (`< 4` error) | Prevents thin limbs/turrets shearing under blunt kid scissors on `160 gsm`. |
| `MIN_EXTERIOR_CORNER_DEG` | **`>= 45°`** | `30°–45°` | `>= 30°` | Prevents crumpled needle spikes in backpacks/folders. |
| `MIN_CONCAVE_OPENING_MM` | **`>= 8.0 mm`**, `>= 60°` (or `R >= 3 mm`), `depth <= 1.2×W` | `5.0–8.0 mm` | `>= 5.0 mm` | Blunt `3 mm` scissor blades cannot pivot in narrow notches. |
| `INTERIOR_CUTOUTS` | **`0` (Banned in catalog)** | — | `>= 15 mm` dia, `>= 5 mm` rim (*Maker Only*) | Classrooms ban craft knives; windows/arches are printed decals or bottom-open arches (`>= 14 mm`). |
| `GLUE_TAB_DEPTH_MM` | **`10.0 mm`** (range `10–12 mm`) | `8.0–10.0 mm` | `>= 6.0 mm` | Standard `18–22 mm` glue sticks smear onto walls on `< 10 mm` tabs. |
| `GLUE_TAB_HINGE_MIN_MM` | **`>= 20.0 mm`** (target `>= 24 mm`) | `14.0–20.0 mm` | `>= 12.0 mm` | Resists glue-stick shear and lets small fingers press flat. |
| `TAB_BEVEL_DEG` / `SEPARATION_MM` | `30°` chamfer · **`>= 3.0 mm`** spine & neighbor gap | `2.0–3.0 mm` | `>= 2.0 mm` | Absorbs `±1.5–2.0 mm` child glue registration offset without binding. |
| `RIDGE_CREST_BRIDGE_MM` | **`>= 14.0 mm`** & `>= 50%` width | `12.0–14.0 mm` | `>= 12.0 mm` | Prevents mountain-ridge tear on `160 gsm`. |
| `MAX_UNBRACED_CREST_MM` | **`<= min(22.0 mm, deckLengthMm - 4.0 mm)`** above ridge | `22–28 mm` (still `<= deckLengthMm - 2.5 mm`) | `<= min(30.0 mm, deckLengthMm - 2.5 mm)` | Prevents crest droop on `160 gsm` (`250 gsm` is `3.375×` stiffer via `t³`) and guarantees a solid deck neck before the back tab hinge. |
| `INTER_PIECE_GAP_MM` | **`8.0 mm`** (`5.0 mm` clear between `1.5 mm` bleed edges) | `7.5 mm` | `>= 6.0 mm` | Stops rough-cutting kids from slicing neighbor pieces. |

### Paper Stock Physics (`PAPER_STOCK_PRESETS`)
- **`school-160` (`160 gsm`, `thicknessMm = 0.20`, Default):** Feeds smoothly through classroom laser/inkjet copiers, folds cleanly with a thumbnail (zero scoring tool), no ink cracking. Kinematics always factors `O_B(θ) = (0, t·(1+cos θ)/2, 0)` and stacked thickness `N·t`.
- **`cardstock-250` (`250 gsm`, `thicknessMm = 0.30`):** `3.375×` bending stiffness (`(0.3/0.2)³`) for crisp diorama walls. Widens fold-flat stack clearances automatically and adds a *"Score folds with ruler / Falzen mit Lineal"* cue to Sheet 1's Material Strip.

### Real A4 & US Letter Packing Math (1-Sheet Starter Proof)
- **Page Envelopes:** A4 `210.0 × 297.0 mm` | US Letter `215.9 × 279.4 mm` | Shared envelope `210.0 × 279.4 mm`.
- **Usable Packing Area (`10.0 mm` margins; `24.0 mm` Sheet 1 strip; `14.0 mm` Sheet 2+ footer):**
  - **Sheet 1:** A4 **`190.0 × 253.0 mm`** | Letter **`195.9 × 235.4 mm`** | Shared **`190.0 × 235.4 mm`**.
  - **Sheet 2+:** A4 **`190.0 × 263.0 mm`** | Letter **`195.9 × 245.4 mm`**.
- **Default `classroom-1sheet` Stage (`180 × 126 mm`, `halfDepth = 63 mm`, safe fold-flat reach `<= 57 mm`):**
  - Placed unrotated (`0°`) at top of Sheet 1 (`180 × 126 mm`), leaving **`190.0 × 119.0 mm` (A4)** and **`195.9 × 101.4 mm` (US Letter)** below the `8.0 mm` scissor gap.
  - **Proven 1-Sheet Starter Packing inside shared `190.0 × 101.4 mm`:**
    - Bottom row (`y: 75..101 mm`): 2 A-frame standees horizontal side-by-side (`88 × 26 mm` + `8 mm` gap + `88 × 26 mm` = `184 × 26 mm`).
    - Upper row (`y: 0..67 mm`, `8 mm` vertical gap): 1 V-fold centerpiece (`<= 58 × 58 mm` flat) + 2 compact parallel-stage props (`<= 36–46 × 66 mm` unfolded: `H = 32 mm, D = 14 mm` + `20 mm` tabs, `d + h = 46 <= 57 mm`), leaving `>= 26 × 66 mm` spare margin.
- **Optional `standard` Stage (`220 × 150 mm`, `halfDepth = 75 mm`, *2-Sheet Diorama*):**
  - Rotates `90°` on Sheet 1 (`150 × 220 mm`), packing 2–3 standees in the `32–37.9 mm` side lane; Sheet 2 holds 5–8 pop-up pieces + bridges + mounted toppers.

### One-Piece Closed-Base A-Frame Standee Net (Wave 1 Mandate)
- **Layout (1 piece, 3 straight folds, 1 glue swipe):**
  `[Floor Flap 14 mm] —(valley)— [Front Silhouette H = 32–36 mm] —(mountain top bridge >= 12 mm)— [Back Silhouette H] —(valley)— [Beveled Glue Tab 10 mm]`
- **Unfolded Strip:** `26–34 × 88–96 mm` (starter standees `H = 32–34 mm` → **`88–92 mm`**, fitting cleanly in Sheet 1's `101.4 mm` US Letter height or `184 mm` paired horizontal width).
- **Stability:** Overlapping the `10 mm` glue tab onto the `14 mm` floor flap creates a closed double-bottom triangular truss with `~30°` tip resistance on both `160 gsm` and `250 gsm`. Chunky sticker-cut outline (`>= 6 mm` features, `>= 3 mm` margin around limbs/props).

### Photocopier-Proof B&W & Color Line Hierarchy + Export Rules

| Element | **Coloring-Page (B&W)** | **Color Print** | **96-DPI Cricut SVG (Craft Pro)** |
|---|---|---|---|
| **Panel Fills** | `100% #FFFFFF` pure white (0% halftone) | Matte gouache `L* >= 55` (`< 15%` dark accent area — anti-curl on `160 gsm`) + `1.5 mm` outer cut bleed | `#artwork` layer (Print-then-Cut optional) |
| **Outer Cut (`cut`, `tab-cut`)** | Solid `#000000`, **`0.50 mm`** (`1.42 pt`) | Solid `#1A1E22`, **`0.50 mm`** | `#cut` group, solid continuous path |
| **Interior Artwork (`art`)** | Solid `#222222`, **`0.30 mm`** (`<= 0.38 mm` major — visibly thinner than cutline) | `#25292E`, `0.30–0.38 mm` outlines | `#artwork` group |
| **Mountain Fold (*Bergfalte*)** | **Dash-Dot `[5.0, 1.8, 1.2, 1.8] mm`**, **`0.32 mm`**, `#444444` | Same dash-dot, **`0.32 mm`**, `#C84B31` | `#score-mountain`, **solid un-dashed** path |
| **Valley Fold (*Talfalte*)** | **Short Even Dash `[2.2, 2.2] mm`**, **`0.32 mm`**, `#444444` | Same even dash, **`0.32 mm`**, `#1F7A63` | `#score-valley`, **solid un-dashed** path |
| **Glue Tabs & Target Pads** | `#FFFFFF` + **`45°` vector hatch** (`0.18 mm`, `2.5 mm` pitch, `#666666`) + dashed border `[2.0, 1.5]` (`0.28 mm`) | Bare white tab + same `45°` hatch + dashed border | `#annotations` group (non-cut) |
| **Step Numbers & Legend Arrows** | **Vector circle (`r=2.6 mm`, white fill) + WinAnsi ASCII `1, 2, 3`** (`>= 10 pt` bold); vector `▲`/`▼` triangles | Same 100% WinAnsi-safe vector badges | `#annotations` group |

- **Default `foldGuideStyle`:** `'on-piece'` in both Color and B&W (zero extra Fold Map sheet); `'margin-ticks'` optional in Craft Pro.
- **96-DPI Cricut SVG Standard:** Emit exact 96-DPI user units (`MM_TO_PX_96 = 96 / 25.4`), `width="${pxW}px" height="${pxH}px" viewBox="0 0 ${pxW} ${pxH}"` with `data-dpi="96" data-width-mm="..." data-height-mm="..."`, clean semantic `<g>` layers (`#artwork`, `#cut`, `#score-mountain`, `#score-valley`, `#annotations`), and solid un-dashed score strokes so Cricut scoring wheels/styli never micro-cut. Multi-sheet bundles export via pure-TS store-only PKZIP (`src/core/export/zip.ts`).

---

## 5. Pure-Core Architecture (`src/core/`, MIT) & `papercrank` Port Audit

### File-by-File Audit of `/Users/manuelmoepert/01_Dev/papercrank/src/core/`

| Source Path (`papercrank/src/core/`) | LOC | Verdict | Action & Engineering Notes |
|---|---|---|---|
| `kinematics/vec3.ts` | 89 | **Port cleanly** | Port `degToRad`, `radToDeg`, `clamp`, `vec3` ops, `computeAABB3D` → `src/core/math/vec3.ts`. |
| `geometry/index.ts` | 835 | **Port cleanly** | Port 2D ops, `polygonsOverlap2D`, `measureMinPolygonFeatureWidthMm`, spine-guarded tab math, `computePanelBleedPolygon`, `sanitizeWinAnsiText` → `src/core/math/vec2.ts`. Add `countConcaveNotches2D()`; strip automata/greeting constants. |
| `verify/collision.ts` | 375 | **Port cleanly** | Port cached ear-clipping `computePanelTriangulationIndices` + `trianglesIntersect3D` → `src/core/verify/collision.ts`. |
| `verify/tabs.ts` | 735 | **Port cleanly** | Port `HostedTabFootprint`, `computeVFoldTabStartSetbackMm`, `computeMechanismTabFootprints` → `src/core/verify/tabs.ts`. Rename `base-card` → `stage-base`, update defaults to R3 (`10 mm` tab, `3 mm` clearance). |
| `kinematics/index.ts` | 1,930 | **Port + extend** | Port closed-form 0°–180° V-fold, parallel-stage, cross-bridge, 1-level parent mount & `stackLayer` → `src/core/kinematics/solve.ts`. Strip greeting/vellum/foil; add `solveStandeePose` (with `trayProgress`) & `solveSceneCaption`. |
| `unfold/packer.ts` | 438 | **Port + extend** | Port multi-heuristic maximal-rectangles 0°/90° packer → `src/core/unfold/packer.ts`. Strip `automata-box`; add `sheet1StripReserveMm = 24`, `INTER_PIECE_GAP_MM = 8.0`, and 3-tier priority packing. |
| `unfold/geometry.ts` | ~1,500 | **Port + extend** | Port V-fold, parallel-stage, cross-bridge & stage-base nets → `src/core/unfold/geometry.ts`. Strip greeting/foil/vellum; add `unfoldAFrameStandee()`. |
| `unfold/index.ts` | 506 | **Port + trim** | Port `unfoldPopUpDocument` → `unfoldScene` + topological `buildGlueOrderStrip()` in `src/core/unfold/unfold.ts`. Drop automata & gift finishing dispatch. |
| `verify/index.ts` | 2,677 | **Port + slim** | Port pop-up 0°–180° sweep, flat-closure, overhang, thickness, 3D collision, tab overlap, ridge-crest & decal checks → `src/core/verify/verify.ts`. Add R3 thresholds, caption bounds, standee floor checks & `computePrintBudget()`. |
| `export/pdf.ts` | 1,535 | **Port + streamline** | Port pure-TS PDF 1.4 writer (`ByteBuffer`, WinAnsi EN+DE, `72/25.4` pt/mm, cut bleed, `50 mm` ruler) → `src/core/export/pdf.ts`. Add vector-clipped `45°` glue hatch + vector circled ASCII badges + vector `▲`/`▼` legend cues. Strip automata/foil/vellum/gift/fold-map. |
| `export/svg.ts` | 1,177 | **Port + fix 96-DPI** | Port layered SVG → `src/core/export/svg.ts`. **Fix critical Cricut bug:** emit true 96-DPI `px` units (`96/25.4`) and un-dashed score paths for Cricut export; keep exact-mm Print Preview SVG. |
| `export/zip.ts` | 360 | **Port cleanly** | Port pure-TS store-only PKZIP + IEEE CRC-32 → `src/core/export/zip.ts` for multi-sheet Craft Pro Cricut packs. |
| `export/shared.ts` | 2,146 | **Redesign / trim** | Keep `MM_TO_PT`, R4 `LINE_STYLES`, label/tab placement, WinAnsi fitting, Sheet 1 strip builder → `src/core/export/shared.ts`. Drop ~65% card/gift/fold-map/automata/foil bloat. |
| `types.ts` | 999 | **Redesign** | Clean v1 `FoldorioDocument` + `CatalogRecipe` + `CompiledScene` IR in `src/core/types.ts`. |
| `model/{index,migrate,metadata}.ts` | 1,329 | **Redesign** | Clean `schemaVersion: 1` (`src/core/model/schema.ts`): `PAPER_STOCK_PRESETS`, `STAGE_PRESETS`, strict validator, deterministic serializer. Zero v1→v2 migration baggage. |
| `verify/autofix.ts` | 2,094 | **Redesign** | Replaced by preventive **Automatic Snap-Zone Solver** (`src/core/solver/snapZones.ts`) + ~150-LOC Craft Pro *Snap Safe* clamp. |
| `index.ts` | 65 | **Redesign** | Clean Foldorio MIT public barrel (`src/core/index.ts`). |
| `automata/*` (5 files) | 150 KB | **Omit** | Explicit non-goal. |
| `unfold/giftFinishing.ts` | 371 | **Omit** | Explicit non-goal (belly bands & gift tags). |

### Acyclic Module Dependency DAG (`src/core/`)
`types.ts` ← `math/{vec2,vec3}.ts` ← `model/schema.ts` ← `solver/snapZones.ts` ← `kinematics/solve.ts` ← `verify/{collision,tabs,verify}.ts` ← `unfold/{geometry,packer,unfold}.ts` ← `export/{shared,pdf,svg,zip}.ts` ← `index.ts`

- Strictly enforced by `eslint.config.js` (zero Three.js, DOM, `window`, `document`, WebAudio, TTS, or network).
- Vitest `node` target: `< 500 ms` (well below `< 1s` invariant).

### Automatic Snap-Zone Solver (`src/core/solver/snapZones.ts`)
- **`compileScene(doc, catalog)`:** Evaluates each `PlacedObject`'s `recipe.buildProfile(resolvedSize, palette)` and compiles deterministic closed-form mechanisms honoring `t = paperStock.thicknessMm`:
  - `backdrop-spine`: Symmetric inward `v-fold` (`αF = αB = 45°`, `βF = βB ∈ [52°, 62°]`, exact `αF + βF = αB + βB`, `3.0 mm` spine tab relief) OR rear `parallel-stage`.
  - `mid-stage` / `foreground`: Closed-form 4-bar `parallel-stage` (`riser = backOffset`, `deck = frontOffset`, `d + h <= halfDepth - edgeMargin - t`). Auto-selects `tabPlacement: 'inward'` whenever `offsetMm >= tabDepthMm + 3.0 + t` (`>= 13.3 mm`), else `'outward'` when `offsetMm + tabDepthMm <= hostSpan - 2.0`. `cross-bridge` auto-anchors to two matching parallel stages (`|offsetA - offsetB| <= 0.5 mm`) or uses a bottom-tabbed standalone bridge.
  - `mounted-child` (`MAX_MOUNT_DEPTH = 1`): Compact mounted `v-fold` topper (wings `>= 20 mm`, `10 × 20 mm` tabs) hosted only on panels/decks with `W >= 44 mm` and `H/D >= 24 mm`, clamped inside parent bounds with `2·t` stack clearance.
  - `floor-standee`: Placed on front floor avoiding `base-front` tab footprints (`>= 3 mm`) and sibling standees (`>= 4 mm`).
  - `surface-decal`: Clamped inside stage margins (`>= 2 mm`), stage-parametric floor height clearing the `front-apron` `SceneCaption` (`z ∈ [45, 61 mm]` on `180 × 126 mm`).
- **`solveSnapPlacement(doc, recipe, candidatePos, catalog)` (`< 2 ms` budget):** Checks 2D hosted tab footprints (`convexPolygonsOverlap2D`, `>= 3.0 mm` separation), closed 0° overhang, and fast 5-angle `[0, 45, 90, 135, 180]` 3D collision; if blocked, runs deterministic spiral search (`±2 mm` X steps up to `±40 mm` + depth tiers) to snap to nearest valid green ghost.

### 3-Tier Bin-Packing & Unified `computePrintBudget()`
- **3-Tier Maximal-Rectangles Packer:** Tier 0 anchors `stage-base` on Sheet 1 (testing `0°` and `90°`); Tier 1 packs pop-up pieces across multi-heuristic trials (`top-left`, `bssf`, `blsf`, `INTER_PIECE_GAP_MM = 8.0`); Tier 2 opportunistically packs A-frame standees into leftover Sheet 1 free rectangles before opening Sheet 2.
- **Unified Live Print Budget Formula (`src/core/verify/verify.ts`):**
  - `sheets = flatNet.sheets.length` (`1` Green · `2` Amber · `3+` Coral)
  - `minutes = Math.round(2.5 + Σ_popup[0.6 + 0.006 * outerPerimeterMm + 0.25 * concaveNotchCount + 0.35 * foldLineCount + 0.55 * glueTabCount] + Σ_standee[1.6] + (sheets - 1) * 1.0)`  
    *(where `concaveNotchCount` = reflex vertices `> 20°` on flat cut outline; `SceneCaption` = `0 min`; B&W popover shows separate `"+10 min coloring"` note. Thresholds: `<= 22 min` Green · `23–35 min` Amber · `> 35 min` Coral.)*
  - `scissorsSafe`: `'scissors-safe' | 'tricky-cuts' | 'maker-only'` driven directly by R3 constants (`<= 10` pieces, `0` cutouts, `>= 6 mm` feature, `>= 10 × 20 mm` tabs, `>= 8 mm / 60°` notch, mount depth `<= 1`), listing offending `objectIds` for 1-tap UI fixes.

---

## 6. Frozen Wave 1 TypeScript Interface Drafts (`src/core/types.ts`)

```ts
export const FOLDORIO_SCHEMA_VERSION = 1 as const;

export interface Vec2 { readonly x: number; readonly y: number; }
export interface Vec3 { readonly x: number; readonly y: number; readonly z: number; }
export type Polygon2D = readonly Vec2[];
export type Polygon3D = readonly Vec3[];
export interface AABB2D { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number; }
export interface AABB3D {
  readonly minX: number; readonly minY: number; readonly minZ: number;
  readonly maxX: number; readonly maxY: number; readonly maxZ: number;
}

export type PaperStockId = 'school-160' | 'cardstock-250';
export type StagePresetId = 'classroom-1sheet' | 'standard' | 'custom';
export type PageSizeId = 'A4' | 'LETTER';
export type PrintColorMode = 'color' | 'coloring-page';
export type FoldGuideStyle = 'on-piece' | 'margin-ticks';
export type LocaleId = 'en' | 'de';
export type WorldThemeId = 'storybook-castle' | 'woodland-camp' | 'ocean-island' | 'custom';
export type ColorRole = 'primary' | 'secondary' | 'roof' | 'foliage' | 'accent' | 'trim';

export type SnapZoneId =
  | 'backdrop-spine'
  | 'mid-stage'
  | 'foreground'
  | 'mounted-child'
  | 'floor-standee'
  | 'surface-decal';

export type CatalogPrimitiveKind = 'parallel-stage' | 'v-fold' | 'cross-bridge' | 'standee' | 'decal';
export type ParentMountSurface = 'stage-back-hinge' | 'stage-front-hinge' | 'vfold-front-hinge' | 'vfold-back-hinge';
export type StandeeBaseKind = 'a-frame'; // Wave 1: closed-base A-frame only

export interface PaperStockSpec {
  readonly id: PaperStockId;
  readonly gsm: 160 | 250;
  readonly thicknessMm: 0.2 | 0.3;
  readonly minTabWidthMm: number;   // 10.0 mm default
  readonly minClearanceMm: number;  // 3.0 mm target
  readonly minFeatureWidthMm: number; // 6.0 mm scissors-safe
}

export interface StageConfig {
  readonly preset: StagePresetId;   // default 'classroom-1sheet' (180×126 mm)
  readonly widthMm: number;         // 180 (1-sheet) | 220 (2-sheet diorama)
  readonly heightMm: number;        // 126 (1-sheet) | 150 (2-sheet diorama)
  readonly paperStockId: PaperStockId; // default 'school-160'
  readonly edgeMarginMm: number;    // default 3.0 mm
  readonly floorColor: string;
  readonly backdropColor: string;
  readonly outerCoverColor: string;
}

export type PaletteOverride = Partial<Readonly<Record<ColorRole, string>>>;

export interface CraftProMechanismOverrides {
  readonly widthMm?: number;
  readonly frontOffsetMm?: number;
  readonly backOffsetMm?: number;
  readonly riserLengthMm?: number;
  readonly deckLengthMm?: number;
  readonly frontAngleDeg?: number;
  readonly backAngleDeg?: number;
  readonly frontWingAngleDeg?: number;
  readonly backWingAngleDeg?: number;
  readonly ridgeLengthMm?: number;
  readonly tabPlacement?: 'inward' | 'outward';
}

export interface PlacedObject {
  readonly id: string;
  readonly source?: 'catalog' | 'custom'; // Wave 1 uses 'catalog'; Wave 2 hook
  readonly recipeId: string;
  readonly zone: 'backdrop-spine' | 'mid-stage' | 'foreground' | 'mounted-child';
  readonly xMm: number;
  readonly depthSlot: 'near' | 'mid' | 'far' | number;
  readonly scale: number;           // Play Mode clamped per recipe (~0.85..1.15); Craft Pro [0.65, 1.35]
  readonly flipX?: boolean;
  readonly customColors?: PaletteOverride;
  readonly parentObjectId?: string; // required when zone === 'mounted-child' (MAX_MOUNT_DEPTH = 1)
  readonly parentSurface?: ParentMountSurface;
  readonly bridgeAnchorIds?: readonly [string, string];
  readonly mechanismOverrides?: CraftProMechanismOverrides;
}

export interface StandeeCharacter {
  readonly id: string;
  readonly source?: 'catalog' | 'custom';
  readonly recipeId: string;
  readonly baseKind: StandeeBaseKind;
  readonly stagePosMm: { readonly x: number; readonly z: number };
  readonly yawDeg: number;
  readonly scale: number;
  readonly customColors?: PaletteOverride;
}

export interface SurfaceDecal {
  readonly id: string;
  readonly recipeId: string;
  readonly target: 'stage-floor' | 'stage-backdrop';
  readonly posMm: Vec2;
  readonly rotationDeg: number;
  readonly scale: number;
  readonly customColors?: PaletteOverride;
}

export interface SceneCaption {
  readonly title: string;           // WinAnsi EN+DE, max 32 chars
  readonly titleDe?: string;
  readonly author?: string;         // WinAnsi EN+DE, max 28 chars (author / class / subtitle)
  readonly authorDe?: string;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly style: 'ribbon' | 'minimal';
  readonly color?: string;
}

export interface PrintOptions {
  readonly pageSize: PageSizeId;
  readonly colorMode: PrintColorMode;         // default 'color'
  readonly marginMm: number;                  // default 10.0 mm (12.0 mm Craft Pro toggle)
  readonly includeCalibrationRuler: boolean;  // default true (50 mm)
  readonly includeGlueOrderStrip: boolean;    // default true (24 mm Sheet 1 strip)
  readonly foldGuideStyle: FoldGuideStyle;    // default 'on-piece'
  readonly cricutSvgEnabled: boolean;         // Craft Pro toggle
  readonly locale: LocaleId;
}

export interface FoldorioDocument {
  readonly schemaVersion: typeof FOLDORIO_SCHEMA_VERSION;
  readonly id: string;
  readonly title: string;
  readonly titleDe?: string;
  readonly worldThemeId: WorldThemeId;
  readonly defaultAngleDeg: number;           // default 90°
  readonly stage: StageConfig;
  readonly objects: readonly PlacedObject[];
  readonly standees: readonly StandeeCharacter[];
  readonly decals: readonly SurfaceDecal[];
  readonly caption?: SceneCaption;
  readonly print: PrintOptions;
}

// ── Catalog Recipe Contract (src/catalog/ → src/core/) ───────────────────────

export type ArtPrimitive =
  | { readonly kind: 'poly'; readonly points: Polygon2D; readonly role: ColorRole; readonly stroke?: 'major' | 'detail' | 'none'; readonly bwFill?: 'white' | 'light-hatch' }
  | { readonly kind: 'rect'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly rx?: number; readonly role: ColorRole; readonly stroke?: 'major' | 'detail' | 'none'; readonly bwFill?: 'white' | 'light-hatch' }
  | { readonly kind: 'circle'; readonly cx: number; readonly cy: number; readonly r: number; readonly role: ColorRole; readonly stroke?: 'major' | 'detail' | 'none'; readonly bwFill?: 'white' | 'light-hatch' }
  | { readonly kind: 'arch'; readonly cx: number; readonly y: number; readonly w: number; readonly h: number; readonly role: ColorRole; readonly stroke?: 'major' | 'detail' | 'none'; readonly bwFill?: 'white' | 'light-hatch' }
  | { readonly kind: 'polyline'; readonly points: readonly Vec2[]; readonly role: ColorRole; readonly stroke: 'major' | 'detail' };

export type RecipeProfileSpec =
  | { readonly primitive: 'parallel-stage'; readonly ridgeWidthMm?: number; readonly riserLeftProfile?: readonly Vec2[]; readonly riserRightProfile?: readonly Vec2[]; readonly ridgeCrestProfile?: readonly Vec2[]; readonly deckLeftProfile?: readonly Vec2[]; readonly deckRightProfile?: readonly Vec2[]; readonly artByPanel: { readonly 'stage-riser'?: readonly ArtPrimitive[]; readonly 'stage-deck'?: readonly ArtPrimitive[] } }
  | { readonly primitive: 'v-fold'; readonly preferredWingAngleDeg?: number; readonly frontProfile?: readonly Vec2[]; readonly backProfile?: readonly Vec2[]; readonly artByPanel: { readonly 'v-front-wing'?: readonly ArtPrimitive[]; readonly 'v-back-wing'?: readonly ArtPrimitive[] } }
  | { readonly primitive: 'cross-bridge'; readonly topProfile?: readonly Vec2[]; readonly artByPanel: { readonly 'cross-bridge'?: readonly ArtPrimitive[] } }
  | { readonly primitive: 'standee'; readonly silhouetteOutline: Polygon2D; readonly topBridgeWidthMm: number; readonly floorFlapMm: number; readonly frontArt: readonly ArtPrimitive[]; readonly backArt?: readonly ArtPrimitive[] }
  | { readonly primitive: 'decal'; readonly target: 'stage-floor' | 'stage-backdrop'; readonly stageParametric?: boolean; readonly art: readonly ArtPrimitive[] };

export interface CatalogRecipe {
  readonly id: string;
  readonly world: Exclude<WorldThemeId, 'custom'>;
  readonly name: { readonly en: string; readonly de: string };
  readonly primitive: CatalogPrimitiveKind;
  readonly allowedZones: readonly SnapZoneId[];
  readonly canHostChildren?: boolean;
  readonly nominalSizeMm: { readonly widthMm: number; readonly heightMm: number; readonly depthMm: number };
  readonly safeScaleRange: readonly [number, number];
  readonly defaultPalette: Readonly<Record<ColorRole, string>>;
  readonly buildProfile: (
    sizeMm: { readonly widthMm: number; readonly heightMm: number; readonly depthMm: number },
    palette: Readonly<Record<ColorRole, string>>,
    stageContext?: { readonly stageWidthMm: number; readonly stageHalfDepthMm: number },
  ) => RecipeProfileSpec;
}

// ── Compiled Kernel IR, 3D Pose, Verification, Print Budget & FlatNet ────────

export interface CompiledScene {
  readonly document: FoldorioDocument;
  readonly paperStock: PaperStockSpec;
  readonly mechanisms: readonly PopUpMechanism[];  // VFold | ParallelStage | CrossBridge
  readonly standees: readonly ResolvedStandee[];
  readonly decals: readonly ResolvedDecal[];
  readonly caption?: ResolvedCaption;
}

export interface SolvedStandee3D {
  readonly standeeId: string;
  readonly frontPanel: SolvedPanel3D;
  readonly backPanel: SolvedPanel3D;
  readonly basePanel: SolvedPanel3D;
  readonly footCenterWorldMm: Vec3;
  readonly trayProgress: number;    // 0 on stage (theta >= 45°) → 1 parked in front tray (theta <= 15°)
}

export interface StagePose3D {
  readonly angleDeg: number;
  readonly baseFront: SolvedPanel3D;
  readonly baseBack: SolvedPanel3D;
  readonly allPanels: readonly SolvedPanel3D[];
  readonly allCreases: readonly SolvedCrease3D[];
  readonly standees: readonly SolvedStandee3D[];
  readonly caption?: SolvedCaption3D;
}

export type ScissorsSafetyLevel = 'scissors-safe' | 'tricky-cuts' | 'maker-only';

export interface PrintBudget {
  readonly sheets: number;
  readonly sheetBand: 'green' | 'amber' | 'coral';
  readonly minutes: number;
  readonly minuteBand: 'green' | 'amber' | 'coral';
  readonly scissorsSafe: ScissorsSafetyLevel;
  readonly cutPieceCount: number;
  readonly glueTabCount: number;
  readonly coloringNoteMinutes?: number; // 10 in B&W coloring-page mode
  readonly offendingObjectIds: readonly string[];
}

export interface VerificationReport {
  readonly valid: boolean;
  readonly checkedAnglesDeg: readonly number[];
  readonly diagnostics: readonly VerificationDiagnostic[];
  readonly invalidObjectIds: readonly string[];
}

export interface GlueOrderStep {
  readonly stepNumber: number;
  readonly objectId: string;
  readonly labelEn: string;
  readonly labelDe: string;
  readonly tabNumbers: readonly number[];
  readonly kind: 'stage' | 'popup' | 'standee-group';
}

export interface FlatNetResult {
  readonly documentId: string;
  readonly pieces: readonly FlatPiece2D[];
  readonly sheets: readonly PageSheetLayout[];
  readonly totalTabs: number;
  readonly glueOrderStrip: readonly GlueOrderStep[];
}
```
*(Deterministic serialization: `serializeDocument(doc)` sorts keys canonically, strips `undefined`, rounds `mm` to `0.01` and `deg` to `0.1`; `parseDocument(json)` validates strict schema bounds & WinAnsi text with zero silent coercion.)*

---

## 7. 3D Sunlit Craft-Table Stage (WebGL2) & Wave 1 Modular Catalog (27 CC0 Items + 3 Starter Scenes)

### Sunlit Craft-Table Visual Language (`src/app/stage3d/`, WebGL2 Only)
- **Renderer:** `THREE.WebGLRenderer` (WebGL2, `antialias: true`, capped `devicePixelRatio <= 2` for 60 fps on iPads). Zero external HDRIs/textures/fonts — all grain textures generated once via `256×256` offscreen `<canvas>`.
- **Palette ("Sunlit Birch & Sage Craft Studio"):** Birch plywood desk `#eadcc6` (grain `#dfc9ab`, roughness `0.86`), parchment studio backdrop `#faf5eb`, cotton-cream cardstock `#fffdf7` (subtle fiber bump varying `160` vs `250 gsm`), sage snap accent `#2e8b6f`, marigold Craft Pro accent `#e6a23c`, coral warning `#df5545`, charcoal ink `#25292e`.
- **Lighting & Shadows:** Warm key `DirectionalLight` (`#fff6e5`, `1.85`) casting tight-frustum `1024×1024` `PCFSoftShadowMap`, daylight-over-birch `HemisphereLight` (`0.95`), shadowless back rim (`0.30`), plus dynamic spine crease contact shading intensifying as `theta → 0°`.
- **Kid-Safe Orbit Clamps & Camera Chips:** Perspective `fov: 34°`, `phi ∈ [14°, 78°]`, `theta ∈ [-78°, +78°]` (back unlocked only in Craft Pro), zoom `[150, 460 mm]`, pan `±90 mm`. One-tap chips: *Play View* (3/4), *Top Layout*, *Side Fold*.
- **Tactile Feedback & Audio Hooks (`src/audio/`):**
  - Selecting/dragging illuminates only compatible snap zones with translucent sage ghosts (`opacity: 0.55`); placement plays a `140 ms` damped paper-pop spring + `audio.playSnapPlace()`.
  - Fold slider drives `solveStagePose(compiled, theta)` every frame with magnetic detents at `0° / 90° / 180°`, velocity-modulated filtered pink-noise whisper (`onFoldScrub`), and **standee glide-to-tray** below `45°` (driven by `SolvedStandee3D.trayProgress`).
  - Craft Pro overlays reveal translucent hatched glue tabs with WinAnsi-matching circled numbers (`1, 2, 3`) and a coral dashed **Cover Edge Ghost** whenever a Craft Pro edit pokes past `0°` flat closure.
  - Procedural canvas texture cache (`~5 px/mm`, keyed by `recipeId + palette + colorMode`) renders live **Color** and **B&W Coloring-Page** parity right on the 3D stage.

### Reconciled Wave 1 Modular Catalog (27 CC0-1.0 Items in `src/catalog/`)
Authored as compact 35–70 LOC TypeScript recipes using shared scissors-safe builders in `src/catalog/primitives.ts` (`rect`, `archPanel`, `crenellatedTop`, `layeredConifer`, `gableHouse`, `scallopWave`, `palmCrown`, `aFrameSilhouette`, `bannerRibbon`). All 27 items enforce **R3** (`>= 6 mm` features, `>= 8 mm / 60°` notches, `10 × 20 mm` tabs, `>= 14 mm` ridge bridges, `<= 22 mm` crests, `0` interior cutouts).

#### World 1: Storybook Castle (*Märchenburg*) — 9 Items (`src/catalog/castle.ts`)
| ID | EN / DE Story Name | Primitive & Zone | Size W×H×D (mm) | Notes (Reconciled R1–R4) |
|---|---|---|---|---|
| `castle-keep-vfold` | **Grand Castle Keep** / *Burgturm* | `v-fold` (`backdrop-spine`) | `54 × 48 × 24` | Starter centerpiece (`<= 58×58` flat); bold brick courses & wide `8×6 mm` battlements. |
| `castle-watchtower` | **Corner Watchtower** / *Wachturm* | `parallel-stage` (`mid-stage`) | `34 × 32 × 14` | Starter prop (`d+h = 46 <= 57`, `34×66` flat w/ `10 mm` inward tabs); scalloped roof & printed arch window. |
| `castle-wall-gate` | **Courtyard Battlement** / *Burgmauer* | `parallel-stage` (`mid-stage`/`foreground`) | `44 × 32 × 14` | Starter prop (`44×66` flat, `canHostChildren: true` at `D >= 24` in Large Stage); blank coloring crest shield. |
| `castle-drawbridge` | **Timber Drawbridge** / *Zugbrücke* | `cross-bridge` (`mid-stage`) | `44 × 22 × 16` | `H = 22 mm` clears `>= 20 mm` side-tab hinge (or bottom-tab fallback); bold oak planks. |
| `castle-banner-flag` | **Royal Pennant** / *Burgfahne* | `v-fold` (`mounted-child`) | `28 × 22 × 16` | Compact mounted `v-fold` topper (`10×20` tabs; hosts `W>=44, H/D>=24`); blank coloring pennant. |
| `castle-moon-cloud` | **Storybook Moon & Cloud** / *Mond & Wolke* | `v-fold` (`mounted-child`) | `34 × 22 × 16` | Compact mounted `v-fold` topper (`10×20` tabs); puffy cloud arcs & stars. |
| `castle-moat-decal` | **Cobblestone & Moat** / *Burggraben & Hof* | `decal` (`surface-decal`) | Stage-parametric (`160×40` on 1-sheet) | Clears `front-apron` caption (`z ∈ [3, 43 mm]`); 0 cuts. |
| `castle-knight-standee` | **Brave Knight** / *Tapferer Ritter* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat, `>= 12 mm` top bridge); open shield for markers. |
| `castle-dragon-standee` | **Pocket Dragon** / *Kleiner Drache* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat); wide scalloped wings, chunky sticker border. |

#### World 2: Woodland Camp (*Waldlager*) — 9 Items (`src/catalog/woodland.ts`)
| ID | EN / DE Story Name | Primitive & Zone | Size W×H×D (mm) | Notes (Reconciled R1–R4) |
|---|---|---|---|---|
| `woodland-mountain-vfold` | **Sunlit Pine Ridge** / *Tannenberg* | `v-fold` (`backdrop-spine`) | `56 × 48 × 24` | Starter centerpiece (`<= 58×58` flat); twin snow-cap facets & evergreen flanks. |
| `woodland-cabin-stage` | **Timber Cabin** / *Waldhütte* | `parallel-stage` (`mid-stage`) | `40 × 32 × 14` | Starter prop (`40×66` flat); honey-cedar log bands & printed shutters. |
| `woodland-pine-grove` | **Layered Pine Grove** / *Tannengruppe* | `parallel-stage` (`mid-stage`/`foreground`) | `42 × 32 × 14` | Starter prop (`42×66` flat); bold scalloped conifer tiers (`>= 6 mm` tips). |
| `woodland-tent-vfold` | **Explorer Camp Tent** / *Abenteuerzelt* | `v-fold` (`mid-stage`/`foreground`) | `42 × 34 × 20` | Striped canvas A-tent; wide coloring panels & cozy doorway flap. |
| `woodland-log-bridge` | **Creek Footbridge** / *Holzsteg* | `cross-bridge` (`mid-stage`) | `46 × 22 × 16` | Raised to `H = 22 mm` for `>= 20 mm` tab hinge; rustic rail & plank seams. |
| `woodland-owl-sign` | **Trail Sign & Owl** / *Wegweiser & Eule* | `v-fold` (`mounted-child`) | `28 × 22 × 16` | Compact mounted `v-fold` topper (`10×20` tabs); big owl eyes & writable sign. |
| `woodland-brook-decal` | **Meadow & Brook** / *Wiese & Waldbach* | `decal` (`surface-decal`) | Stage-parametric (`160×40` on 1-sheet) | Clears `front-apron` caption; stream ripples, stones & campfire ring (0 cuts). |
| `woodland-fox-standee` | **Curious Fox** / *Schlauer Fuchs* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat); scout scarf & chunky bushy tail. |
| `woodland-camper-standee` | **Trail Scout** / *Waldforscher* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat); sun hat, backpack & lantern. |

#### World 3: Ocean Island (*Schatzinsel*) — 9 Items (`src/catalog/ocean.ts`)
| ID | EN / DE Story Name | Primitive & Zone | Size W×H×D (mm) | Notes (Reconciled R1–R4) |
|---|---|---|---|---|
| `ocean-cove-vfold` | **Palm Cliff Cove** / *Palmenfelsen* | `v-fold` (`backdrop-spine`) | `56 × 48 × 24` | Starter centerpiece (`<= 58×58` flat); sandstone ledges & broad ribbed palm fronds. |
| `ocean-lighthouse-stage` | **Striped Lighthouse** / *Leuchtturm* | `parallel-stage` (`mid-stage`) | `34 × 32 × 14` | Starter prop (`34×66` flat); alternating stripes & lantern dome crest (`<= 9 mm`, leaving `>= 5 mm` solid deck neck). |
| `ocean-wave-reef` | **Rolling Wave Crest** / *Meereswelle* | `parallel-stage` (`mid-stage`/`foreground`) | `46 × 28 × 14` | Starter prop (`46×62` flat); bold woodblock wave curls & coral tufts. |
| `ocean-palm-vfold` | **Leaning Palm Pair** / *Palmenpaar* | `v-fold` (`mid-stage`/`foreground`) | `44 × 38 × 20` | Twin curved trunks (`>= 6 mm` fronds) & coconut cluster. |
| `ocean-dock-bridge` | **Harbor Plank Pier** / *Hafensteg* | `cross-bridge` (`mid-stage`) | `44 × 22 × 16` | Raised to `H = 22 mm` for `>= 20 mm` tab hinge; driftwood boards & coiled rope. |
| `ocean-sun-gulls` | **Sun & Seagulls** / *Sonne & Möwen* | `v-fold` (`mounted-child`) | `30 × 22 × 16` | Compact mounted `v-fold` topper (`10×20` tabs); solid cloud tab, zero thin wires. |
| `ocean-lagoon-decal` | **Sandy Cove & Lagoon** / *Sandbucht & Lagune* | `decal` (`surface-decal`) | Stage-parametric (`160×40` on 1-sheet) | Clears `front-apron` caption; beach, lagoon & dotted treasure X-map (0 cuts). |
| `ocean-captain-standee` | **Captain Compass** / *Kapitän Kompass* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat); tricorn hat, coat buttons & spyglass. |
| `ocean-chest-standee` | **Treasure Chest & Crab** / *Schatztruhe & Krabbe* | `standee` (`floor-standee`) | `26 × 32 × 14` | Closed-base A-frame (`88 × 26 mm` flat); banded chest & smiling crab. |

### 3 Verified 1-Sheet Starter Scenes (`src/catalog/starters.ts`)
All 3 load on **`classroom-1sheet` (`180 × 126 mm`, `school-160`, `defaultAngleDeg: 90°`)** with **6 cut pieces** (1 stage base + 3 base pop-ups + 2 A-frame standees + 0-cut floor decal + `SceneCaption`), packing into **1 sheet on both A4 and US Letter (~18–21 min)**:
1. **Storybook Castle (*Märchenburg*):** `castle-moat-decal` + `castle-keep-vfold` + `castle-watchtower` + `castle-wall-gate` + `castle-knight-standee` + `castle-dragon-standee` + caption.
2. **Woodland Camp (*Waldlager*):** `woodland-brook-decal` + `woodland-mountain-vfold` + `woodland-cabin-stage` + `woodland-pine-grove` + `woodland-fox-standee` + `woodland-camper-standee` + caption.
3. **Ocean Island (*Schatzinsel*):** `ocean-lagoon-decal` + `ocean-cove-vfold` + `ocean-lighthouse-stage` + `ocean-wave-reef` + `ocean-captain-standee` + `ocean-chest-standee` + caption.

---

## 8. Wave 1 Build Swarm Directory Ownership Map & Build Order

Clean non-overlapping file ownership enables parallel Build Swarm execution with zero merge conflicts:

| Worker Role | Owned Paths (Exclusive Write Scope) | Depends On |
|---|---|---|
| **1. `core-kernel`** | `src/core/types.ts`, `src/core/math/*`, `src/core/model/*`, `src/core/solver/*`, `src/core/kinematics/*`, `src/core/verify/*`, `src/core/index.ts`, `tests/core/*` | None (builds first; freezes `types.ts` early) |
| **2. `core-export`** | `src/core/unfold/*`, `src/core/export/*`, `tests/export/*` | `src/core/types.ts` + `math/*` + `verify/tabs.ts` |
| **3. `catalog-artisan`** | `src/catalog/primitives.ts`, `src/catalog/{castle,woodland,ocean,starters,index}.ts`, `tests/catalog/*` | `src/core/types.ts` |
| **4. `i18n-audio`** | `src/i18n/{en,de,index}.ts`, `src/audio/paperSfx.ts`, `tests/i18n/*` | None (fully parallel) |
| **5. `stage-3d`** | `src/app/stage3d/{renderer,textures,stageMesh,snapGhost,orbit,index}.ts` | `src/core/types.ts` + `StagePose3D` |
| **6. `studio-ui`** | `src/app/state/*`, `src/app/ui/{topBar,palette,foldBar,itemBar,printView,craftPro,captionEditor}.ts`, `src/app/styles/*`, `src/app/main.ts` | Core public API + `catalog` + `i18n-audio` + `stage-3d` |
| **7. `qa-verifier`** | `tests/e2e/studio.spec.ts` + full `./dev check` & Playwright run | All above (read-only audit + E2E tests) |

**Wave 1 Execution Sequence:**
1. **Phase A (Contract Lock):** `core-kernel` lands `src/core/types.ts` + `math/*` + `model/*`.
2. **Phase B (Parallel Build):** `core-kernel` (solver/kinematics/verify), `core-export` (unfold/packer/PDF/SVG/ZIP), `catalog-artisan` (27 CC0 recipes + 3 starters), `i18n-audio` (EN/DE + paper SFX), and `stage-3d` (WebGL2 craft table) run simultaneously in isolated workspaces.
3. **Phase C (Shell Wiring & QA):** `studio-ui` wires the 2-tab app + Craft Pro drawer; `qa-verifier` runs all automated gates & Playwright E2E checks.

---

## 9. Wave 1 Acceptance Criteria & Automated Verification Gates

Wave 1 is complete only when **every** gate below passes cleanly:

1. **Full Repo Quality Gate (`./dev check`):**
   - `eslint .` passes with **0 warnings/errors** (enforcing `src/core/` purity and global zero-TTS rules).
   - `tsc --noEmit` strict typecheck passes with 0 errors.
   - `vite build` produces a clean offline bundle with zero external font/CDN URLs.
2. **Fast Pure-Core Vitest Suite (`./dev test` `< 1.0 s` in `node`):**
   - Closed-form `0° → 180°` kinematics & `160/250 gsm` thickness separation (`O_B(θ)`) invariants.
   - Deterministic `serializeDocument` ↔ `parseDocument` round-trip & schema validation.
   - Snap-Zone Solver collision avoidance (`< 2 ms/query`) & Craft Pro override verification.
3. **Hard 1-Sheet CI Packing Gate (A4 & US Letter):**
   - All 3 Starter Scenes (`Storybook Castle`, `Woodland Camp`, `Ocean Island`) assert `flatNet.sheets.length === 1` on **BOTH** `A4` and `LETTER` with `10 mm` margins, `24 mm` Sheet 1 strip, `10 mm` tabs, and `8.0 mm` inter-piece gaps, with zero placement overlap or page overflow.
4. **27-Item Scissors-Safe Catalog Audit Gate:**
   - Every single item in `src/catalog/` passes `verifyScene()` with zero errors on both `160 gsm` and `250 gsm`, `0` interior cutouts, and `scissorsSafe === 'scissors-safe'` across all Play-Mode `S / M / L` scale presets.
5. **Print & Export Fidelity Gates:**
   - **PDF 1.4 WinAnsi Gate:** Generated Color and B&W Coloring-Page PDFs parse cleanly, include exact `50 mm` calibration ruler (`141.7323 pt`), render EN+DE umlauts (`ÄÖÜäöüß`) accurately, contain zero unencoded Unicode circled/arrow glyphs, and include `45°` vector glue-tab hatching.
   - **96-DPI Cricut SVG Gate:** `exportCricutSvgPages` emits exact 96-DPI `px` dimensions (`210 * 96 / 25.4 = 793.7008 px` on A4), contains `#cut`, `#score-mountain`, `#score-valley`, and emits zero `stroke-dasharray` on Cricut score layers.
6. **Playwright E2E Smoke Suite (`npm run e2e`):**
   - Runs at desktop (`1280×800`) and iPad landscape (`1024×768`) with zero console/page errors: verifies WebGL2 canvas render, starter world load, `0° → 180°` fold slider, Tap-to-Place + Undo/Redo, `EN ↔ DE` switch, `Build World ↔ Print Sheet` tab switch, B&W Coloring-Page preview toggle, PDF download byte validity, and collapsed-by-default `Craft Pro` drawer toggle.

---

## 10. Wave 2 & Wave 3 Parking Lot

Cleanly deferred out of Wave 1 without blocking architecture (schema hooks like `source?: 'catalog' | 'custom'` are already in place):
- **Wave 2 (Classroom Creativity & Batch Tools):** Touch **Draw-Your-Own** cutout pad (with automatic scissors-safe contour smoothing), **Upload Photo/Image Cutout** (client-side contour trim + B&W outline generator), **Classroom Pack Batch PDF** (multi-student bundle + teacher summary sheet), surface texture stamps.
- **Wave 3 (Books, Sharing & Expansion Packs):** **Multi-Spread Pop-Up Books** (2–4 linked spreads + spine binding), zero-server **URL-Hash / QR Share** between classroom iPads, additional CC0 theme packs (*Space Station*, *Dino Valley*, *Coral Reef*).

---

## 11. Key Decisions — User-Approved & Locked

All 3 committee recommendations below were **signed off and locked by the user** before launching the Wave 1 Build Swarm:

1. **Default Stage Size (`180 × 126 mm` vs. `220 × 150 mm`) — LOCKED:**
   - Update the bootstrap stub (`src/core/index.ts`) from `220 × 150 mm` to **`180 × 126 mm` (`classroom-1sheet`)** as the Wave 1 default so all 3 Starter Worlds genuinely print on **1 single A4 or US Letter sheet**, while keeping **`220 × 150 mm`** available as a 1-click *2-Sheet Diorama* preset in the `Worlds` tab.
2. **Wave 1 Physical Craft Simplifications — LOCKED:**
   - Ship **one-piece closed-base A-frame standees only** (dropping `slotted-base` from Wave 1) and enforce **zero interior cutouts** across all 27 Wave 1 catalog items so every built-in scene is 100% classroom scissors-safe on both `160 gsm` and `250 gsm`.
3. **Default Print Style on `Print Sheet` — LOCKED:**
   - Default to **`Color Print`** on first load with **`Coloring Page (B&W)`** placed directly beside it as an equal 1-tap primary card (rather than defaulting to B&W).
