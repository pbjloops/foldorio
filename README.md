# Foldorio

**Build fold-flat 3D pop-up worlds, dioramas & playable paper characters — print on A4/Letter, cut with scissors, and fold.**

Foldorio is a 100% free, open-source, offline-first, zero-login 3D pop-up scene builder designed for kids, parents, teachers, and makers (bilingual **EN + DE**).

## Highlights

- **Drag-and-Drop Pop-Up Worlds:** Place modular buildings, nature elements, backdrops, and **foldable A-frame standee characters** onto a sunlit 3D craft stage.
- **Guaranteed to Fold Flat:** Exact-millimeter pop-up kinematics (`0° → 180°`) automatically snap objects into valid fold zones and prevent jams before you print.
- **Classroom & Kitchen-Table Ready:**
  - Live **Print Budget** (`Sheets · Est. Time · Scissors-Safe`).
  - **Coloring-Page Print Mode (B&W)** for school photocopiers, crayons, and markers.
  - **Zero accounts, zero cloud, zero tracking** — GDPR/DSGVO-friendly on classroom iPads and laptops.
- **Craft Pro Tools:** Pure client-side **A4/US Letter PDF** and **96-DPI Cricut Cut+Score SVG** export with exact `50 mm` calibration rulers and numbered glue tabs.

## Development

```bash
npm install
./dev dev     # Start local dev server on http://127.0.0.1:5175
./dev check   # Lint (incl. src/core purity) + typecheck + Vitest + production build
```

## Licensing

- **Application shell (`src/app/`, `src/audio/`, `src/i18n/`):** GPL-3.0-or-later
- **Pure math & export kernel (`src/core/`):** MIT
- **Modular object catalog (`src/catalog/`) & all user-exported PDF/SVG/JSON files:** CC0-1.0
