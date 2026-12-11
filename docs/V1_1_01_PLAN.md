# Foldorio v1.1.01 — Polish, Print Clarity, Free-Placed Plates & 50-Character Overhaul Blueprint

> **Status:** Committee-Reconciled (`R15`–`R21` unanimous across `craft-architect`, `studio-ux`, `storybook-artist`, `parent-teacher`) — Ready for Waves 1–3 Execution  
> **Release Target:** Foldorio **`v1.1.01`** (`package.json` SemVer **`"1.1.1"`**, building on shipped `1.1.0` / Waves 9–12 `9c51cf2`)  
> **Schema Compatibility:** **`FOLDORIO_SCHEMA_VERSION = 1`** (100% additive & backward-compatible with all v1.0 / v1.1 `.foldorio.json` files, IndexedDB saved worlds, multi-spread books, and `#s=` QR share links)  
> **Licenses:** App `GPL-3.0-or-later` · Pure Core Kernel (`src/core/`) `MIT` · Modular Catalog (`src/catalog/`) & User Exports `CC0-1.0`

---

## 1. Release Summary & Feedback Traceability Matrix

Playtesting **Foldorio 1.1.0** uncovered 7 focused opportunities to make printing cleaner, character customization joyful and bug-free, title plates flexible, and the studio UI simpler for kids and classrooms:

| Source | User Feedback / Discovered Root Cause | Reconciled Decision | Target Wave |
|---|---|---|---|
| **F9** | Cut-Out sheets should only include the Cut line and the Glue Tab (`clean` mode still drew `0.22 mm` solid `tab-hinge` lines in `pdf.ts:769-782` / `svg.ts:389-398` and unconditional `guide` paths in `pdf.ts:895-902` / `svg.ts:503-511`, causing kids to snip glue tabs off) | **`R15`** Strip `tab-hinge`, `guide`, and all M/V fold lines from `clean` Cut-Out pieces (both Color & B&W Coloring-Page); keep artwork, `0.50 mm` cut outline, white 45°-hatched glue tabs/base zones, circled `(1)..(N)` badges inside glue areas, Sheet 1 minimal footer, and intact 96-DPI Cricut `#score-*` layers | **Wave 1** |
| **F10** | Fold-Guide should NOT be all B&W — use colored Mountain & Valley lines on a B&W version of each piece to save ink, and omit the Base (`foldGuide.ts:346-409` spent 67–74 mm on Hero BASE and drew blank empty silhouettes; `shared.ts:102-113` used red + green) | **`R16`** Omit Hero `BASE` diagram (+58% vertical space, boosting piece scale to ~`0.70–0.85x`; keep Step 1 text reminder & handle `0` non-base pieces gracefully); render B&W interior piece linework (`#FFFFFF` fills, `#6E6E6E` `0.20 mm` strokes) underneath colorblind-safe low-ink **Mountain `#C83E2B`** (`▲`, dash-dot) & **Valley `#1D5FA7`** (`▼`, short-dash) creases (<1% color ink); update EN/DE labels (`Fold-Guide` / `Faltanleitung`) | **Wave 1 + Wave 2** |
| **F11** | Remove fixed front-apron name plate; allow dragging a plate/text element anywhere on the base with adjustable plate size & font size (`starters.ts` hardcoded `caption`; `stageMesh.ts:1930-1989` showed a permanent empty ghost; `scene/index.ts:716` blocked drag; `textures.ts:1309` tied font size rigidly to box height) | **`R17`** Remove forced starter captions & empty ghost; upgrade `SceneCaption` backward-compatibly (`xMm`, `yMm`, `widthMm`, `heightMm`, `fontSizePt`, QR keys `x,y,w,h,fs`); add 1-tap & drag-and-drop **`+ Add Title Plate`** onto `base-front` (floor) OR `base-back` (backdrop) with 60fps drag, spine clamp, coral glue-zone overlap cue, **all 3 3D resize handles**, and Selection Pill Plate Size + Font Size (`A− / pt / A+`) + `Ribbon / Text Only` + Delete | **Wave 1 + Wave 2** |
| **F12** | Characters background color isn't showing up in the 3D scene; make it adjustable (**3-part bug:** `textures.ts:1016-1027` hardcodes `'#faf7f0'`; `ui/types.ts:407` hardcodes `'#faf7f0'`; `primitives.ts:2324-2343` `standeeStickerBacking` paints a `0.94`-opacity `trim` polygon covering ~90% of the card) | **`R18`** Add top-level `StandeeCharacter.backgroundColor?: string` (default Warm Cream `#FAF5E8`, QR key `bg`), synced across 3D, Color Print & Thumbnails (`#FFFFFF` in B&W Coloring-Page); remove opaque `0.94` fill from `standeeStickerBacking()` (keep grounded shadow + optional subtle `0.24` halo); add dedicated **Backdrop / Hintergrund** row (7 `L* >= 78` pastels + custom picker) + outfit **"Default" reset dot** in Standee Selection Pill | **Wave 1 + Wave 2** |
| **F13** | Initial 20 (v1.0) Characters did not get a visual upgrade (missing arms/paws/legs, hollow pupil-less white circles, floating props, mouthless faces, 2-shape backs) | **`R19`** Upgrade all **20 initial standees** across all 10 worlds to full Wave 12+ quality: attached limbs/hands/paws/boots/tentacles, grounded shadow, expressive `characterFacePrimitives()`, layered outfits/fur/scales, and full matching back art | **Wave 2** |
| **F14** | Crown Princess has no arms and color options make her look creepy (e.g. green skin); review ALL 50 Characters to be child-friendly (`castle-princess`, `castle-wizard`, `winter-skater` mapped faces to `role: 'foliage'`; `ocean-sailor`, `dino-explorer`, `reef-mermaid` mapped skin to `secondary`; 8 more mapped faces to paper-white `trim`) | **`R20`** Add optional `ArtPrimitive.fixedHex?: string` honored before `palette[prim.role]` in `geometry/art.ts` & `ui/types.ts` (B&W print stays `#FFFFFF`/`#222222`); lock `characterFacePrimitives()` pupils/sclera/cheeks/smiles via `fixedHex`; bake diverse warm natural skin tones (`L* >= 58`) & hair across all 14 human standees; fix all 6 CRITICAL, 6 HIGH, and 18 POLISH Wave 12 standees | **Wave 1 + Wave 2** |
| **F15** | Interactive 3D Build Guide is redundant alongside the live folding 3D scene and the upgraded 2D printed Fold-Guide sheet | **`R21`** Decommission interactive **3D Build Guide** UI & 3D scene step/spotlight mode (`buildGuideBar.ts`, bottom Fold Bar button, scene/overlay/resizeRig guards, unused i18n keys, `wave6-build-guide.spec.ts`), while **preserving** pure-core `src/core/guide/index.ts` (`buildAssemblyGuide()`) which powers the 2D printed Fold-Guide's numbered assembly steps | **Wave 2 + Wave 3** |

---

## 2. Detailed Technical Specifications (`R15`–`R21`)

### 2.1 Core Kernel, Types & Print Export Contracts (`R15`, `R16`, `R17`, `R18`, `R20`)

#### Additive TypeScript Contracts (`src/core/types.ts`, keeping `FOLDORIO_SCHEMA_VERSION = 1`)
- **`ArtPrimitive.fixedHex?: string` (`R20`):**
  - Added as an optional property on all `ArtPrimitive` variants (`poly`, `rect`, `circle`, `arch`, `polyline`).
  - In `src/core/geometry/art.ts` (`expandArtPrimitiveToDecal`) and `src/app/ui/types.ts` (`renderArtPrimitivesSvg`), resolve `const baseColor = prim.fixedHex ?? palette[prim.role] ?? '#888888'`.
  - Preserves `shade`, warm harmonized strokes, and `#FFFFFF`/`#222222` B&W Coloring-Page rendering. Zero breaking changes to the 6 `ColorRole`s or `CURATED_SWATCH_PALETTES`.
- **`StandeeCharacter.backgroundColor?: string` (`R18`):**
  - Top-level optional hex field on `StandeeCharacter` and `ResolvedStandee` (default Warm Cream `'#FAF5E8'`), validated in `src/core/model/index.ts`, compactly encoded as `bg` in `src/core/share/index.ts` (omitted when default).
  - Propagated to `SolvedPanel3D.color` for `standee-front`, `standee-back`, and `standee-base` (`src/core/kinematics/index.ts`) and to unfolded standee fill polygons (`src/core/unfold/geometry.ts`). Always overridden to `'#FFFFFF'` in `'coloring-page'` print mode.
- **Free-Placed Resizable `SceneCaption` (`R17`):**
  - Additive optional fields on `SceneCaption`, `ResolvedCaption`, `SolvedCaption3D`, and `FlatCaption2D`:
    - `xMm?: number` (stage-centered `[-W/2, +W/2]`, default `0`)
    - `yMm?: number` (distance from center spine `[0, H/2]` on `placement` half-page, default legacy outer edge)
    - `widthMm?: number` (`[36, W - 4]`)
    - `heightMm?: number` (`[10, H/2 - 4]`)
    - `fontSizePt?: number` (`[8, 24]`, default `11.5`; author/subtitle scales `0.68x` and remains auto-clamped via `fitTextFontSizePt` so text never overflows)
  - Compact QR share wire keys `x`, `y`, `w`, `h`, `fs` (omitted when default for 0-byte legacy overhead).
  - Extend `DragSession` / `previewDrag` (`src/core/snap/index.ts`) with `kind: 'caption'` supporting live 60fps dragging across BOTH `base-front` (`front-apron`) and `base-back` (`backdrop-header`), clamping strictly inside `>= 1.5 mm` stage edges and spine (never straddling `z = 0`).
  - Extend `computeSafeResizeBounds` for `'caption'` with `allowWidth: true, allowHeight: true`.
  - Emit a non-blocking verification warning (`src/core/verify/index.ts`) + live coral landing-pad highlight when a plate overlaps a `stage-base` glue target zone.

#### Clean Cut-Out Sheet (`R15` — `src/core/export/{pdf,svg,shared}.ts`)
- In default `foldGuideStyle === 'clean'` (for BOTH `'color'` and `'coloring-page'`):
  - **Strip from pieces:** `tab-hinge` (`0.22 mm` solid grey line at `pdf.ts:769-782` & `svg.ts:389-398`), `guide` paths (`pdf.ts:895-902` & `svg.ts:503-511`), and all Mountain/Valley fold lines.
  - **Keep:** Panel fills + `1.5 mm` outer bleed, interior artwork & custom cutouts, `0.50 mm` outer cut outline + open `ridge-crest-cut` slits, bare-white 45°-hatched glue tabs & hosted base target zones, circled WinAnsi `(1)..(N)` badges inside glue areas, free-placed caption artwork, and Sheet 1 minimal calibration footer (50 mm ruler + 2-item `Cut` / `Glue Tab` key + short pointer to Fold-Guide).
  - **Preserve intact:** `exportCricutSvgPages` continues emitting solid un-dashed `#score-mountain` & `#score-valley` `<g>` layers at 96 DPI.

#### Colored M/V Fold-Guide Without Base (`R16` — `src/core/export/{foldGuide,shared,batchPdf}.ts`)
- **Omit Hero `BASE` Diagram:** Remove `baseCard` from Page 1 (`foldGuide.ts:346-409, 1053-1055, 1604-1606`). Reclaims `67–74 mm` (+58% grid height), raising piece diagram scale from ~`0.45x` to ~`0.70–0.85x`. Keep Step 1 (*"1. Fold the Stage Base in half at 90°"* / *"1. Bühne in der Mitte falten (90°)"*) in the numbered Assembly Steps box (`src/core/guide/index.ts`). Return `[]` cleanly when a scene has `0` non-base pieces.
- **B&W Interior Piece Artwork:** Render each piece's `fillPolygons` and `customArtworks` with `#FFFFFF` fills and subtle monochrome `#6E6E6E` (`0.20 mm`) interior strokes (skipping unstroked translucent washes), so kids recognize orientation instantly with zero color fill ink.
- **Colorblind-Safe Low-Ink Fold Lines (<1% ink coverage, photocopy-proof via dash + arrow):**
  - **Mountain (`▲` / *Bergfalte*):** Vermilion **`#C83E2B`** (`RGB [0.784, 0.243, 0.169]`), `0.48 mm`, dash-dot `[4.5, 1.5, 1.0, 1.5]` mm + `#C83E2B` filled `▲` on white halo.
  - **Valley (`▼` / *Talfalte*):** Royal Cobalt **`#1D5FA7`** (`RGB [0.114, 0.373, 0.655]`), `0.48 mm`, short-dash `[2.2, 1.8]` mm + `#1D5FA7` filled `▼` on white halo.
  - Sync `COLOR_LINE_STYLES` and Fold-Guide PDF/SVG vector legends to the exact same pair.

---

### 2.2 3D Craft Table, Selection Pill, Print UI & 3D Build Guide Decommission (`R17`, `R18`, `R21`)

- **Free-Placed Title Plate (`R17`):**
  - Remove hardcoded `caption` from all 10 starters (`src/catalog/starters.ts`) and remove the permanent empty `scene-caption-placeholder` ghost (`src/app/scene/stageMesh.ts`).
  - Top of `Decor & Title` (`palette.ts`) becomes **`+ Add Title Plate`** (supports 1-tap place AND drag-and-drop onto any spot on floor or backdrop).
  - Selecting the plate activates **all 3 3D resize handles** (`resizeRig.ts`: Marigold uniform corner, Sage `scaleX` width, Sage `scaleY` height; `>= 44 CSS px` hits) and shows Play Mode controls directly in the Selection Pill: inline title/subtitle edit, **Plate Size** (`−`/`+`), **Font Size** (`A− / pt / A+`, `8–24 pt` auto-clamped), **Style** (`Ribbon / Text Only`), color swatches, and Delete (`Delete`/`Backspace`).
  - Sync `textures.ts` caption rendering with `resolveCaptionColors` and `fontSizePt`.
- **Adjustable Standee Backdrop (`R18`):**
  - Remove hardcoded `'#faf7f0'` overrides in `src/app/scene/textures.ts:1016-1027` and `src/app/ui/types.ts:407` so `backgroundColor` updates live in 3D, Color Print, and Thumbnails (`#FFFFFF` in B&W Coloring-Page).
  - Remove the opaque `0.94` full-card `trim` fill from `standeeStickerBacking()` (`src/catalog/primitives.ts`); keep soft grounded feet shadow (`opacity: 0.24`) + optional subtle translucent inner glow (`#fffdf9`, `opacity: 0.24`, skipped in B&W).
  - In `selectionBar.ts` (when a standee is selected): add an outfit **"Default" reset dot** + a dedicated **Backdrop / Hintergrund** row with 7 print-safe `L* >= 78` pastels:
    - Warm Cream `#faf5e8` · Sky Mist `#d8ebf6` · Meadow Mint `#d9eedf` · Blossom Blush `#f7dce2` · Sunbeam Butter `#f9ecc6` · Lavender Cloud `#e5ddf4` · Apricot Sand `#f5e2cc` + native `<input type="color">` custom dot (`>= 44 px`).
- **Print UI & EN/DE Copy (`R15`, `R16`):**
  - Update EN/DE strings from *"B&W Fold-Guide"* / *"S/W Faltanleitung"* to ***"Fold-Guide" / "Faltanleitung"*** (hint: *"B&W pieces + colored fold lines (no Base)"* / *"S/W-Teile + farbige Faltlinien (ohne Bühne)"*) and Cut-Out hint (*"Cut lines & glue tabs only"* / *"Nur Schnittlinien & Klebelaschen"*).
  - Handle `0` Fold-Guide pages gracefully in `printView.ts`, `batchPrintModal.ts`, and `topBar.ts` on empty stages.
- **Decommission Interactive 3D Build Guide (`R21`):**
  - Delete `src/app/ui/buildGuideBar.ts` and `tests/e2e/wave6-build-guide.spec.ts`.
  - Remove `Build Guide` button, guide state, keyboard handlers, scene dimming/spotlight hooks, unused CSS (`.f-guide-*`), and unused 3D Build Guide i18n keys across `foldBar.ts`, `types.ts`, `printView.ts`, `main.ts`, `styles.css`, `scene/{stageMesh,overlays,resizeRig,types,index}.ts`, `i18n/{types,en,de}.ts`, and `tests/e2e/wave8-seasons-moods.spec.ts`.
  - **Keep** `src/core/guide/index.ts` and `tests/core/guide.test.ts` intact — `buildAssemblyGuide()` continues powering the 2D printed Fold-Guide's numbered assembly steps.

---

### 2.3 Full 50-Character Child-Friendly Art & Palette Audit (`R19`, `R20`)

#### Shared Art-System Standards (`src/catalog/primitives.ts`)
- **`characterFacePrimitives()` defaults via `fixedHex`:** espresso pupils (`#3c2e26`), crisp white sclera & catchlight sparkles (`#fffdf9`), soft rosy cheeks (`#f0a49e`, `stroke: 'none'`, `opacity: 0.42`), warm smiles (`#6b3f36`).
- **Inclusive print-safe skin constants (`L* >= 58`):** `SKIN_PEACH = '#f4d5bc'`, `SKIN_HONEY = '#e8be96'`, `SKIN_CARAMEL = '#d4a27c'`, `SKIN_CHESTNUT = '#bd8a68'`. Applied via `fixedHex` (with natural hair tones) across all 14 human standees so outfit swatches NEVER produce green/blue/paper-white skin (zero extra skin-picker UI clutter).
- **Non-negotiable bar for all 50 characters:** warm smiling faces with pupiled sparkling eyes, complete attached arms/hands/wings/paws/legs holding props naturally, grounded shadow, full front + back art, CIE `L* >= 55`, zero interior cutouts, B&W Coloring-Page clean.

#### A. Initial 20 (v1.0) Standees — Full Visual Upgrade (`R19`)
| World | Standee ID | Concrete Front + Back Upgrade |
|---|---|---|
| **Castle** | `castle-knight-standee` | Armored arms/gauntlets holding shield & pennant, greaves/boots, warm visor face + smiling eyes, fuller back cape/plume/belt |
| **Castle** | `castle-dragon-standee` | Front claws, stubby feet, curled side tail, horned brow, pupiled sparkling eyes + smile, full winged back + tail |
| **Woodland** | `woodland-fox-standee` | Attached front paws/legs, inner ear tufts, fluffy scarf knot, pupiled eyes + snout/smile, full back with ears & bushy white-tipped tail |
| **Woodland** | `woodland-camper-standee` | `fixedHex` warm skin + hair curls, full arms/hands holding lantern & walking stick, hiking shorts/boots, smile, full hat/hair/backpack back |
| **Ocean** | `ocean-captain-standee` | `fixedHex` warm skin + beard/hair, coat sleeves/hands holding compass & rolled map, cuffed boots, smile, full hat/coat-tails back |
| **Ocean** | `ocean-chest-standee` | Timber planks/rivets/spilling coins on chest + connected claw arms, 4 legs, pupiled sparkling eyes & wide smile on crab + crab back |
| **Space** | `space-astronaut-standee` | Puffy spacesuit arms/gloves waving & holding mini flag, split legs/boots, chest hoses/buttons, visor reflection + antennae, detailed jetpack back |
| **Space** | `space-bot-standee` | Articulated accordion arms/clamps, wheeled/booted feet, pupiled glowing eyes w/ catchlights, chest buttons, full head/antenna/battery back |
| **Dino** | `dino-trex-standee` | Second waving little arm, sturdy clawed legs, curling tail, belly stripes, pupiled sparkling eye + cute grin, dorsal ridges on back |
| **Dino** | `dino-trike-standee` | 3rd nose horn, scalloped frill spots, 4 sturdy legs, pupiled sparkling eyes + smile munching fern, tail & frill detail on back |
| **Reef** | `reef-turtle-standee` | Rear flippers, hexagonal scute mosaic, pupiled sparkling eyes + smile, head & 4 flippers on back |
| **Reef** | `reef-octopus-standee` | Replace 3 disconnected bottom circles with 6 curling scalloped tentacles + suction dots, pupiled sparkling eyes + rosy grin, matching back tentacles |
| **Winter** | `winter-sledder-standee` | `fixedHex` warm skin + hair peeking from beanie, parka sleeves connecting to mittens holding sled rope, snow boots, pupiled sparkling eyes, pom-pom/scarf/hood back |
| **Winter** | `winter-snowman-standee` | Forked twig fingers, coal-dot smile, pupiled sparkling eyes, holly sprig on hat, scarf tail/hat/twig arms back |
| **Arctic** | `arctic-bear-standee` | Hugging bear arms/front paws, snout + pupiled sparkling eyes + smile, dangling scarf end, ears/scarf knot/tail back |
| **Arctic** | `arctic-penguin-standee` | Earmuff headband arc, pupiled sparkling eyes, heart-shaped facial mask, flippers/earmuffs/tail back |
| **Spring** | `spring-gardener-standee` | `fixedHex` warm skin + dark hair bun, flowing kimono sleeves & hands holding blossom basket, tabi sandals, pupiled sparkling eyes, detailed back obi bow & hairpin |
| **Spring** | `spring-shiba-standee` | Warm fur-tone cheek markings, attached front legs/paws, inner ears, pupiled sparkling eyes + happy shiba grin, ears/bandana knot/curly tail back |
| **Autumn** | `autumn-scarecrow-standee` | Straw hands/tufts, overalls straps/buttons, boots on wooden post, warm stitched burlap face w/ pupiled button eyes + straw tufts, complete hat/patch back |
| **Autumn** | `autumn-hedgehog-standee` | Tiny front paws holding acorn/leaf, jagged quill texture arcs, rounded ears, pupiled sparkling eyes + snout, rich quill/apple/leaf back |

#### B. Wave 12 Standees (30) — Child-Friendly Fixes & Polish (`R20`)
- **6 CRITICAL (Missing/Stick Arms + Green/Blue Skin):**
  1. `castle-princess-standee`: add graceful sleeves, forearms & hands (one on gown, one holding flower/wand) + `fixedHex` warm skin & honey-gold hair (gown/crown stay recolorable).
  2. `castle-wizard-standee`: add flared robe sleeves & hands gripping wand + mini spellbook; `fixedHex` warm skin & white beard.
  3. `ocean-sailor-standee`: add striped sleeves & hands gripping spyglass; `fixedHex` warm skin & chestnut hair (fixes `secondary` skin & `foliage` green hair).
  4. `dino-explorer-standee`: add rolled khaki sleeves & hands holding magnifying glass + hair tufts under hat (front & back); `fixedHex` warm skin.
  5. `winter-skater-standee`: replace stick-line arms with solid tapered coat sleeves + fur cuffs connected to mittens; `fixedHex` warm skin & chestnut hair.
  6. `reef-mermaid-standee`: replace floating oval stubs with graceful curved arms & hands (waving / cradling pearl); `fixedHex` warm skin & auburn/coral hair (tail stays recolorable).
- **6 HIGH (Paper-White Faces / Floating Props / Missing Arms):**
  - `woodland-bear-standee` (curved bear arms/paws holding basket), `woodland-raccoon-standee` (arms gripping lantern + seated feet), `space-commander-standee` (`fixedHex` warm skin + bangs inside visor, gloved hands, leg split), `reef-diver-standee` (`fixedHex` warm skin + hair inside helmet, wetsuit arms + diving gloves), `arctic-explorer-standee` (`fixedHex` warm skin + hair fringe contrasting against fur ruff, mittens attached to sleeves holding compass), `autumn-farmer-standee` (`fixedHex` warm skin + chestnut braids, bent sleeves & hands cradling pumpkin/wheat).
- **18 POLISH (Locked Facial Contrast + Limb/Pose Refinements):**
  - `castle-unicorn` (hind-leg hint), `woodland-deer` (dainty hooves), `ocean-parrot` (wing-feather lines), `ocean-dolphin` (shift face onto head rostrum), `space-alien` (lock sclera/pupil/cheeks; keep alien skin recolorable), `space-dog` (short suit arms to paws), `dino-bronto` (toenail arcs), `dino-stego` (shift head slightly left/forward w/ short neck so profile pops), `reef-clownfish` (catchlight contrast), `winter-reindeer` (sturdier antlers), `winter-husky` (locked pupils/catchlights), `arctic-seal` (warm nose/eyes), `arctic-narwhal` (tail peek on front), `spring-bunny` (arm sleeves to paws), `spring-cat` (crisp nose/whiskers), `spring-crane` (crisp crown/eye), `autumn-squirrel` (forelegs to paws), `autumn-owl` (locked eye/cheek contrast).

---

## 3. Dependency-Ordered 3-Wave Roadmap & Model Suggestions

```mermaid
flowchart LR
  W1["Wave 1: Core Contracts, Clean Cut-Outs,\nColored M/V Fold-Guide & Art Helpers\n(R15, R16, R17 core, R18/R20 hooks)"]
  W2["Wave 2 (Parallel): 3D/UI + Decommission 3D Guide\n|| All 50 Characters Overhaul\n(R17, R18, R19, R20, R21)"]
  W3["Wave 3: SemVer 1.1.1 Bump, Expanded Tests,\nFull E2E & Visual QA Gate\n(v1.1.01 Release)"]
  W1 --> W2 --> W3
```

| Wave | Scope | Disjoint Ownership | Recommended Model | Verification Gate |
|---|---|---|---|---|
| **Wave 1** | Core kernel, Cut-Out & Fold-Guide exporters, `primitives.ts` art/skin/backdrop helpers | **A (`core-kernel-export`):** `src/core/**`, `tests/core/**`, `tests/export/**`<br>**B (`art-helpers`):** `src/catalog/primitives.ts` | **Gemini 4 Neon (High)** *(or Claude Opus 5.5 High)* | `./dev check` green; `tests/core/` `< 1s`; 0 `tab-hinge`/`guide`/fold lines on `clean` Cut-Outs; Cricut scores intact; Fold-Guide omits Base & uses `#C83E2B`/`#1D5FA7` over B&W interior art |
| **Wave 2** | 3D/UX (draggable plate, standee backdrops, Print UI copy, R21 3D Build Guide removal) + all 50 standees across 2 disjoint 5-world batches | **A (`ui-scene-ux`):** `src/app/**`, `src/i18n/**`, `src/catalog/starters.ts`<br>**B (`standees-worlds-1`):** `src/catalog/{castle,woodland,ocean,space,dino}.ts`<br>**C (`standees-worlds-2`):** `src/catalog/{reef,winter,arctic,spring,autumn}.ts` | **Track A:** **Gemini 4 Neon (High)**<br>**Tracks B & C:** **Gemini 4 Neon (Medium)** *(or High for maximum detail)* | `./dev check` green; 0 `foliage`/`secondary`/`trim` human skin; 0 `DECAL_OUT_OF_BOUNDS`; 0 interior cutouts; 3D Build Guide cleanly removed (`src/core/guide/index.ts` intact) |
| **Wave 3** | Version bump (`1.1.1`), expanded catalog/E2E tests, R21 E2E cleanup, full `npm run e2e` & visual screenshot sign-off | **A (`release-qa`):** `package.json`, `package-lock.json`, `tests/catalog/**`, `tests/e2e/**`<br>**B (`verifier`):** read-only audit & visual review | **Gemini 4 Neon (High)** | `./dev check` (`< 1s` core Vitest), full `npm run e2e` 100% pass, all 10 starters 1-sheet A4 & US Letter, and 5 inspected Playwright screenshots |

---

## 4. Ready-to-Paste Execution Prompts (Waves 1–3)

### Wave 1 Prompt — Core Contracts, Clean Cut-Outs, Colored M/V Fold-Guide & Art Helpers
> **Recommended Model:** `Gemini 4 Neon (High)`

```text
/swarm Implement **Foldorio v1.1.01 — Wave 1 (Core Contracts, Clean Cut-Out Sheets, Colored M/V Fold-Guide Without Base, and Character Art Helpers)** strictly following `docs/V1_1_01_PLAN.md` (§2.1, §2.3) and `AGENTS.md`.

Execution structure (2 parallel workers with strictly zero file overlap, plus 1 read-only verifier):
1. `core-kernel-export` owns `src/core/**`, `tests/core/**`, and `tests/export/**`:
   - `src/core/types.ts`:
     - Add optional `readonly fixedHex?: string` to all `ArtPrimitive` variants (backward-compatible).
     - Add optional `readonly backgroundColor?: string` to `StandeeCharacter` and `ResolvedStandee` (default `'#FAF5E8'`).
     - Extend `SceneCaption`, `ResolvedCaption`, `SolvedCaption3D`, and `FlatCaption2D` with optional `xMm?: number` (stage-centered `[-W/2, +W/2]`), `yMm?: number` (distance from spine `[0, H/2]` on `placement` half-page), `widthMm?: number` (`[36, W - 4]`), `heightMm?: number` (`[10, H/2 - 4]`), and `fontSizePt?: number` (`[8, 24]`, default `11.5`; author scales `0.68x` and remains auto-clamped via `fitTextFontSizePt`). Keep `FOLDORIO_SCHEMA_VERSION = 1`.
     - Extend `DragSession` / `DragPreviewResult` to support `kind: 'caption'` dragging freely on both `base-front` (`front-apron`) and `base-back` (`backdrop-header`).
   - `src/core/geometry/art.ts`: Resolve `prim.fixedHex ?? palette[prim.role] ?? '#888888'` in `expandArtPrimitiveToDecal` while preserving `shade`, warm stroke harmonization, and `#FFFFFF`/`#222222` B&W Coloring-Page output.
   - `src/core/model/index.ts` & `src/core/share/index.ts`: Validate & round `StandeeCharacter.backgroundColor` (QR wire key `bg`) and new `SceneCaption` fields (`x, y, w, h, fs` omitted when default for 0-byte legacy overhead).
   - `src/core/snap/index.ts`, `src/core/kinematics/index.ts`, `src/core/unfold/geometry.ts`, `src/core/verify/index.ts`:
     - Resolve `standee.backgroundColor` (default `'#FAF5E8'`) onto `standee-front`, `standee-back`, and `standee-base` `SolvedPanel3D.color` AND unfolded standee fill polygons (`#FFFFFF` in `coloring-page` mode).
     - Resolve free `SceneCaption` `xMm/yMm/widthMm/heightMm/fontSizePt` onto `base-front` or `base-back`, clamp strictly inside stage margins (`>= 1.5 mm` from edges and spine — never straddle `z = 0`), emit a non-blocking warning if overlapping a `stage-base` glue target zone, and implement `createDragSession`/`previewDrag` + `computeSafeResizeBounds` (`allowWidth: true`, `allowHeight: true`) for `'caption'`.
   - `src/core/export/shared.ts`, `pdf.ts`, `svg.ts`:
     - **Cut-Out Sheet (`clean` default for both Color & B&W Coloring-Page, R15):** Strip `tab-hinge` (`0.22 mm`) lines, `guide` paths, and all Mountain/Valley fold lines from pieces. Keep artwork, `0.50 mm` cut outline + ridge-crest slits, white 45°-hatched glue tabs & base target zones, circled `(1)..(N)` badges inside glue areas, and Sheet 1 minimal footer (50 mm ruler + 2-item Cut/Glue Tab key). Keep 96-DPI Cricut SVG solid `#score-mountain`/`#score-valley` layers intact.
     - Honor `FlatCaption2D.fontSizePt` in both `pdf.ts` and `svg.ts`.
     - Update `COLOR_LINE_STYLES` and Fold-Guide colors to colorblind-safe low-ink **Mountain `#C83E2B`** (`0.48 mm`, dash-dot `[4.5, 1.5, 1.0, 1.5]` + `#C83E2B` `▲`) and **Valley `#1D5FA7`** (`0.48 mm`, short-dash `[2.2, 1.8]` + `#1D5FA7` `▼`).
   - `src/core/export/foldGuide.ts` & `batchPdf.ts` (R16):
     - **Omit the Hero `BASE` diagram completely** (reclaiming vertical space so pieces render larger on 1 page); keep Step 1 text reminder (*"Fold Stage Base at 90°"*) in Assembly Steps (`src/core/guide/index.ts` stays intact!); return `[]` cleanly when a scene has 0 non-base pieces.
     - Render each piece as a **B&W linework version** (`#FFFFFF` fills, crisp monochrome `#6E6E6E` `0.20 mm` interior artwork strokes from `fillPolygons` & `customArtworks`, skipping unstroked translucent washes) underneath the **colored `#C83E2B` Mountain / `#1D5FA7` Valley fold lines** and colored `▲`/`▼` indicators. Update legend in PDF & SVG to show the colored M/V lines.
   - Update & expand `tests/core/**` and `tests/export/**` verifying all new contracts, zero `tab-hinge`/`guide`/fold lines on `clean` Cut-Outs, Cricut scores intact, colored M/V + B&W interior art + omitted Base on Fold-Guide, `fixedHex`, `backgroundColor`, and free `SceneCaption` drag/resize/QR round-trips.
2. `art-helpers` owns `src/catalog/primitives.ts` ONLY:
   - Update `standeeStickerBacking()`: remove the opaque `0.94` full-card `trim` fill polygon so `StandeeCharacter.backgroundColor` shows cleanly edge-to-edge in 3D, Color Print, and Thumbnails; keep the soft grounded feet shadow oval (`stroke: 'none'`, `opacity: 0.24`) and an optional subtle translucent inner halo glow (`#fffdf9`, `stroke: 'none'`, `opacity: 0.24`, skipped in B&W).
   - Upgrade `characterFacePrimitives()`: default espresso pupils (`fixedHex: '#3c2e26'`), crisp white sclera & catchlight sparkles (`fixedHex: '#fffdf9'`), soft rosy cheeks (`fixedHex: '#f0a49e'`, `stroke: 'none'`, `opacity: 0.42`), and warm smiles (`fixedHex: '#6b3f36'`) so faces stay warm and friendly under every swatch palette (still overridable via options).
   - Export inclusive print-safe (`L* >= 58`) storybook skin-tone constants (`SKIN_PEACH`, `SKIN_HONEY`, `SKIN_CARAMEL`, `SKIN_CHESTNUT`) and curated `STANDEE_BACKDROP_SWATCHES` (`#faf5e8`, `#d8ebf6`, `#d9eedf`, `#f7dce2`, `#f9ecc6`, `#e5ddf4`, `#f5e2cc`) for Wave 2.
3. `verifier` (read-only): audits `src/core/` purity (zero Three.js/DOM/WebAudio/network), zero TTS, backward compatibility, and runs `./dev check` (`tests/core/` < 1s).

Verification gate: `./dev check` passes with 0 errors and `tests/core/` Vitest < 1s.
```

---

### Wave 2 Prompt — 3D/UX Polish, Decommission 3D Build Guide & All 50 Characters Overhaul
> **Recommended Models:** `Gemini 4 Neon (High)` for `ui-scene-ux` (and `verifier`); `Gemini 4 Neon (Medium)` *(or `High`)* for `standees-worlds-1` and `standees-worlds-2`.

```text
/swarm Implement **Foldorio v1.1.01 — Wave 2 (Draggable Resizable Title Plate, Adjustable 3D Standee Background Color, Updated Fold-Guide/Cut-Out UI, Decommission Interactive 3D Build Guide, and Child-Friendly Visual Overhaul of All 50 Standees)** strictly following `docs/V1_1_01_PLAN.md` (§2.2, §2.3) and `AGENTS.md`.

Run 3 parallel workers with strictly zero file overlap (plus 1 read-only verifier):

1. `ui-scene-ux` owns `src/app/**`, `src/i18n/**`, and `src/catalog/starters.ts`:
   - **Remove fixed starter name plates & empty ghost (R17):** Remove hardcoded `caption` from all 10 starters in `src/catalog/starters.ts` (keep 2 default standees & 1-sheet A4/Letter packing) and remove the permanent empty `scene-caption-placeholder` ghost in `src/app/scene/stageMesh.ts`.
   - **Draggable, Resizable Title Plate (R17 — `stageMesh.ts`, `resizeRig.ts`, `textures.ts`, `scene/index.ts`, `palette.ts`, `selectionBar.ts`, `main.ts`, `styles.css`):**
     - Replace the top `Decor & Title` card with a clean **`+ Add Title Plate`** card supporting both 1-tap place and drag-and-drop onto any spot on the stage floor (`base-front`) or backdrop (`base-back`).
     - Make the plate selectable (`SelectionState`), 60fps draggable across floor <-> backdrop with floating quad + sage/coral landing ghost (coral if overlapping a glue zone, clamped off the center spine), and resizable via **all 3 3D resize handles** (`uniform`, `scaleX` width, `scaleY` height; `>= 44 CSS px` hits).
     - Add Selection Pill controls (`>= 44 px` touch targets): inline title/subtitle edit, **Plate Size** (`−`/`+`), **Font Size** (`A− / pt / A+`, `8–24 pt` auto-clamped), **Style** (`Ribbon / Text Only`), color swatches, and Delete (`Delete`/`Backspace` supported).
     - Harmonize 3D caption painting in `textures.ts` with `resolveCaptionColors` and `fontSizePt`.
   - **Fix & Expose Adjustable Standee Background Color (R18 — `textures.ts`, `ui/types.ts`, `selectionBar.ts`, `main.ts`):**
     - Remove the hardcoded `'#faf7f0'` override in `src/app/scene/textures.ts` (`paintPanelCanvas`) and `src/app/ui/types.ts` (`renderRecipeThumbnailSvg`) so `panel.color` / `backgroundColor` renders live in 3D and thumbnails (still `#FFFFFF` in B&W Coloring-Page). Honor `ArtPrimitive.fixedHex` in `renderArtPrimitivesSvg`.
     - In `selectionBar.ts` when a standee is selected, add a **"Default" reset dot** to outfit swatches AND a dedicated **Backdrop / Hintergrund** row with the 7 `L* >= 78` pastel swatches (`#faf5e8`, `#d8ebf6`, `#d9eedf`, `#f7dce2`, `#f9ecc6`, `#e5ddf4`, `#f5e2cc`) + native `<input type="color">` custom dot (all `>= 44 px`).
   - **Print Sheet & Batch Print UI + EN/DE i18n (R15, R16 — `printView.ts`, `batchPrintModal.ts`, `craftPro.ts`, `topBar.ts`, `src/i18n/{types,en,de}.ts`):**
     - Update all EN/DE copy from *"B&W Fold-Guide"* / *"S/W Faltanleitung"* to ***"Fold-Guide" / "Faltanleitung"*** (hint: *"B&W pieces + colored fold lines (no Base)"* / *"S/W-Teile + farbige Faltlinien (ohne Bühne)"*) and Cut-Out hint (*"Cut lines & glue tabs only"* / *"Nur Schnittlinien & Klebelaschen"*).
     - Handle `0` Fold-Guide pages gracefully in `printView.ts`, `batchPrintModal.ts`, and `topBar.ts` when a stage has no pop-ups/standees.
   - **Decommission Interactive 3D Build Guide (R21 — keep `src/core/guide/index.ts` for 2D Fold-Guide steps!):**
     - Delete `src/app/ui/buildGuideBar.ts`.
     - Remove the `Build Guide` button, keyboard shortcuts, and guide-mode state from `src/app/ui/foldBar.ts`, `src/app/ui/types.ts`, `src/app/ui/printView.ts` (any 3D guide trigger/link), `src/app/main.ts`, and `.f-guide-*` / build-guide CSS rules in `src/app/styles.css`.
     - Remove 3D Build Guide spotlight/step/dimming hooks and guards from `src/app/scene/{stageMesh,overlays,resizeRig,types,index}.ts`.
     - Remove unused interactive 3D Build Guide strings from `src/i18n/{types,en,de}.ts` (preserving all 2D printed Fold-Guide copy).

2. `standees-worlds-1` owns `src/catalog/{castle,woodland,ocean,space,dino}.ts` ONLY:
   - Use `fixedHex`, upgraded `characterFacePrimitives()`, `standeeStickerBacking()`, and inclusive warm skin tones (`L* >= 58`) from `src/catalog/primitives.ts`.
   - **Full Visual Upgrade of Initial 10 (v1.0) Standees (R19)** (full front + back art, attached limbs/hands/paws/boots, grounded shadow, pupiled sparkling smiling faces, per `docs/V1_1_01_PLAN.md` §2.3A):
     - `castle-knight-standee`, `castle-dragon-standee`, `woodland-fox-standee`, `woodland-camper-standee`, `ocean-captain-standee`, `ocean-chest-standee`, `space-astronaut-standee`, `space-bot-standee`, `dino-trex-standee`, `dino-trike-standee`.
   - **Child-Friendly Fixes & Polish on Wave 12 Standees (15, R20 per `docs/V1_1_01_PLAN.md` §2.3B):**
     - **CRITICAL:** `castle-princess-standee` (graceful sleeves/arms/hands holding flower/wand, `fixedHex` warm skin & honey hair), `castle-wizard-standee` (flared robe sleeves & hands holding wand/book, `fixedHex` warm skin & white beard), `ocean-sailor-standee` (striped sleeves & hands holding spyglass, `fixedHex` warm skin & chestnut hair), `dino-explorer-standee` (rolled sleeves & hands holding magnifying glass, hair tufts under hat, `fixedHex` warm skin).
     - **HIGH:** `woodland-bear-standee`, `woodland-raccoon-standee`, `space-commander-standee`.
     - **POLISH:** `castle-unicorn-standee`, `woodland-deer-standee`, `ocean-parrot-standee`, `ocean-dolphin-standee`, `space-alien-standee`, `space-dog-standee`, `dino-bronto-standee`, `dino-stego-standee`.

3. `standees-worlds-2` owns `src/catalog/{reef,winter,arctic,spring,autumn}.ts` ONLY:
   - Use `fixedHex`, upgraded `characterFacePrimitives()`, `standeeStickerBacking()`, and inclusive warm skin tones (`L* >= 58`) from `src/catalog/primitives.ts`.
   - **Full Visual Upgrade of Initial 10 (v1.0) Standees (R19)** (full front + back art, attached limbs/paws/flippers/6 curling octopus tentacles, grounded shadow, pupiled sparkling smiling faces, per `docs/V1_1_01_PLAN.md` §2.3A):
     - `reef-turtle-standee`, `reef-octopus-standee`, `winter-sledder-standee`, `winter-snowman-standee`, `arctic-bear-standee`, `arctic-penguin-standee`, `spring-gardener-standee`, `spring-shiba-standee`, `autumn-scarecrow-standee`, `autumn-hedgehog-standee`.
   - **Child-Friendly Fixes & Polish on Wave 12 Standees (15, R20 per `docs/V1_1_01_PLAN.md` §2.3B):**
     - **CRITICAL:** `winter-skater-standee` (solid tapered coat sleeves + fur cuffs connected to mittens, `fixedHex` warm skin & chestnut hair), `reef-mermaid-standee` (graceful curved arms & hands waving/holding pearl, `fixedHex` warm skin & auburn hair; tail recolorable).
     - **HIGH:** `reef-diver-standee`, `arctic-explorer-standee`, `autumn-farmer-standee`.
     - **POLISH:** `reef-clownfish-standee`, `winter-reindeer-standee`, `winter-husky-standee`, `arctic-seal-standee`, `arctic-narwhal-standee`, `spring-bunny-standee`, `spring-cat-standee`, `spring-crane-standee`, `autumn-squirrel-standee`, `autumn-owl-standee`.

4. `verifier` (read-only): audits all 50 standees for zero `role: 'foliage'`/`'secondary'`/`'trim'` human skin, zero `DECAL_OUT_OF_BOUNDS`, 0 interior cutouts, CIE `L* >= 55`, B&W Coloring-Page hygiene, clean R21 3D Build Guide removal (with `src/core/guide/index.ts` intact), and `./dev check` green.
```

---

### Wave 3 Prompt — Release QA, `1.1.1` (`v1.1.01`) Bump, Full E2E & Visual Sign-Off
> **Recommended Model:** `Gemini 4 Neon (High)`

```text
/swarm Implement **Foldorio v1.1.01 — Wave 3 (Version Bump, Expanded Tests, R21 E2E Cleanup, Full E2E & Visual QA Gate)** strictly following `docs/V1_1_01_PLAN.md` and `AGENTS.md`.

Execution structure (1 QA author + 1 read-only visual verifier):
1. `release-qa` owns `package.json`, `package-lock.json`, `tests/catalog/**`, and `tests/e2e/**` (if any bug is found in `src/`, report to `@coordinator` instead of editing `src/`):
   - Bump `package.json` and `package-lock.json` root `"version"` to `"1.1.1"` (valid SemVer for release `v1.1.01`).
   - Expand `tests/catalog/catalog-i18n-audio.test.ts`:
     - Verify all 125 recipes pass `verifyScene()` with 0 errors on `160` & `250 gsm`, 0 cutouts, `scissors-safe`, CIE `L* >= 55`, B&W Coloring-Page hygiene, and 1-sheet A4 & US Letter packing across all 10 starters (0 forced starter captions, 2 default standees).
     - Verify all 50 standees have non-empty front & back art, grounded shadow backing, no human face mapped to landscape `foliage` role, and clean `backgroundColor` propagation across 3D, Print, and Thumbnails.
   - **3D Build Guide Decommission Cleanup (R21):** Delete `tests/e2e/wave6-build-guide.spec.ts` and remove any 3D Build Guide button checks in `tests/e2e/wave8-seasons-moods.spec.ts` (keep `tests/core/guide.test.ts` intact since `buildAssemblyGuide()` still powers the 2D printed Fold-Guide).
   - Update any existing `tests/e2e/*.spec.ts` assertions affected by removing default starter captions or renaming *"B&W Fold-Guide"* -> *"Fold-Guide"*, and add `tests/e2e/wave13-v1101-polish.spec.ts` testing:
     1. Cut-Out sheet has ONLY Cut lines + Glue Tabs (zero `tab-hinge`, `guide`, or M/V lines on pieces) while Cricut SVG preserves score layers.
     2. Fold-Guide omits `BASE`, renders B&W piece interior linework with colored `#C83E2B` Mountain & `#1D5FA7` Valley lines, and handles an empty stage cleanly.
     3. Adding, dragging (floor -> backdrop), resizing (3D handles + Plate Size & Font Size `A−`/`A+`), and deleting a Title Plate with 0 console errors.
     4. Changing a Standee's Backdrop color live in 3D + verifying `castle-princess-standee` keeps natural warm skin and visible arms across all curated outfit swatches.
     5. Bottom Fold Bar renders cleanly without the decommissioned `Build Guide` button.
   - Run `./dev check` (`tests/core/` < 1s) and full `npm run e2e`, and capture 5 full-window `1440x900` Playwright screenshots (saved in your brain directory, zero stray files in repo):
     1. Clean Cut-Out SVG preview (Cut lines + Glue Tabs only)
     2. Colored M/V Fold-Guide preview on B&W pieces (no Base)
     3. Draggable, resized Title Plate placed on stage with Selection Pill controls & clean bottom Fold Bar (no `Build Guide` button)
     4. Crown Princess + upgraded initial Castle standees in 3D with custom pastel Backdrop color AND alternate outfit swatch applied (proving natural skin + arms!)
     5. Upgraded initial + Wave 12 characters showcase in Coral Reef / Autumn Meadow
2. `verifier` (read-only): audits `git status`/`git diff`, verifies `./dev check` + `npm run e2e`, and visually inspects ALL 5 Playwright screenshots via `read_file` (checking child-friendly character anatomy/skin, Fold-Guide color & grayscale legibility, Cut-Out purity, 3D standee backdrops, and clean Fold Bar without 3D Build Guide) before reporting `@coordinator [done]`.
```
