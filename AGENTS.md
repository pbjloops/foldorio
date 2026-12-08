# Foldorio — Agent & Engineering Charter

**Foldorio** is a 100% free, open-source, offline-first sunlit 3D pop-up scene & paper playset builder for kids, parents, teachers, and makers (GPL-3.0-or-later app + MIT `src/core/` math kernel + CC0-1.0 modular objects & user exports).

## Product Focus & Scope Guardrail

- **Core Fantasy:** Build a custom, fold-flat **pop-up world / diorama / storybook playset** on a sunlit craft table, populate it with **modular pop-up objects** and **loose foldable standee characters**, verify in real time that it folds flat (`0° → 180°`), and print ready-to-cut A4/Letter sheets.
- **Play-First, Pro-Ready:**
  - Default experience is joyful, touch/iPad-friendly drag-and-drop with story vocabulary (*Castle Tower*, *Pine Grove*, *Brave Knight Standee*) — zero engineering jargon.
  - Classroom-native essentials: **live 1-Sheet Print Budget** (`Sheets · Minutes · Scissors-Safe`), **Coloring-Page Print Mode (B&W outlines)** for school printers & markers, **text title/caption plaques** (book reports / *Lesekiste*), and **custom drawing / image cutout** support.
  - Optional collapsible **Craft Pro** drawer exposes exact-mm mechanism parameters, fold/tab overlays, and 96-DPI Cricut SVG export for makers & hobbyists.
- **Explicit Non-Goals:**
  - **No greeting cards** (no envelope presets, belly bands, or gift-card framing).
  - **No cardboard automata** (no cams, cranks, skewers, or cereal-box gears).
  - **No arbitrary freeform mesh origami** — every pop-up object maps to composable parametric primitives (`parallel-stage`, `v-fold`, `cross-bridge`, `decal`, `standee`) with exact closed-form kinematics.

## Non-Negotiable Technical Invariants

1. **Strict Layer Boundaries**
   - `src/core/` is **100% pure TypeScript**: zero `three`, zero DOM, zero `window`/`document`, zero WebAudio, zero network, zero browser APIs. Enforced automatically by `eslint.config.js`.
   - `src/core/` unit tests MUST execute in `< 1s` under Vitest (`node` environment).
   - `src/app/` is a thin sunlit 3D craft-table shell (Three.js **WebGL2**, never WebGPU) that renders and edits `src/core/` state.
   - `src/catalog/` holds plain CC0-1.0 modular object & standee templates validated against `src/core/`.

2. **Exact-Millimeter Coordinate System**
   - Every coordinate, length, width, depth, offset, and thickness is stored and computed in **exact millimeters (`mm`)**.
   - Angles in document JSON and public APIs are in **degrees (`deg`)**; trigonometric internals convert to radians.
   - 3D Stage frame (right-handed, Three.js Y-up):
     - `+X`: right along the stage spine (gutter), centered at `x = 0` (`[-W/2, +W/2]`).
     - `+Y`: up off the craft desk.
     - `+Z`: forward toward the viewer along the resting front half-page (`[0, +H/2]`).
   - Base spine lies on the `X`-axis (`y = 0, z = 0`).
     - Front half-page rests flat along `u_F = (0, 0, +1)` with upward normal `n_F = (0, 1, 0)`.
     - Back half-page hinges by opening angle `theta in [0°, 180°]` along `u_B(theta) = (0, sin(theta), cos(theta))` with inner normal `n_B(theta) = (0, -cos(theta), sin(theta))`.
   - Supported paper stocks include school drawing paper (`160 gsm`, `0.20 mm`) and matte cardstock (`250 gsm`, `0.30 mm`). Never omit thickness clearance from kinematics or verification.

3. **Three.js WebGL2 Only (Never WebGPU)**
   - Always use `THREE.WebGLRenderer` (WebGL2 context). Never import `three/webgpu` or `WebGPURenderer`.
   - Fixed Vite dev server port is **`5175`** (`strictPort: true`) so Foldorio never collides with `paperboing` (`5173`) or `papercrank` (`5174`).

4. **Strict Zero Human Voice / Zero TTS**
   - Never use `speechSynthesis`, `SpeechSynthesisUtterance`, voice recordings, or spoken narration.
   - Feedback is communicated via tactile 3D motion, snap hints, numbered tabs, red collision halos, and subtle toggleable procedural WebAudio paper SFX (`src/audio/`).

5. **Bilingual EN + DE from Day One**
   - All user-facing UI strings live in `src/i18n/en.ts` and `src/i18n/de.ts`, using natural, idiomatic German craft terminology (*Bergfalte*, *Talfalte*, *Klebelasche*, *Aufstellfigur*, *Ausmal-Druck*, *Druckbogen*).

6. **Zero-Cost, Zero-Login Offline-First PWA**
   - Zero cloud accounts, zero telemetry/tracking, zero paid APIs, zero remote fonts or CDN assets required at runtime — classroom-ready and GDPR/DSGVO-safe out of the box.

## Verification Workflow

Run `./dev check` before reporting any change complete:

```bash
./dev check   # eslint (incl. core purity & zero-TTS) + tsc --noEmit + vitest + vite build
./dev test    # fast Vitest unit suite (<1s)
./dev dev     # local dev server on http://127.0.0.1:5175
```
