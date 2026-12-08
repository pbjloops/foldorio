import { DEFAULT_STAGE_HEIGHT_MM, DEFAULT_STAGE_WIDTH_MM } from '../core/index.ts';

const app = document.getElementById('app');

if (app) {
  app.innerHTML = `
    <main style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
      <section style="max-width:520px;background:#fffdf9;border:1px solid rgba(37,41,46,0.12);border-radius:18px;padding:28px;box-shadow:0 10px 28px rgba(42,34,24,0.1);">
        <h1 style="margin:0 0 8px;font-size:24px;">Foldorio</h1>
        <p style="margin:0 0 12px;color:#586068;line-height:1.5;">
          Sunlit 3D pop-up scene &amp; paper playset studio — ready for v1 build.
        </p>
        <p style="margin:0;font-size:13px;color:#1f8a70;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">
          Stage ${DEFAULT_STAGE_WIDTH_MM} × ${DEFAULT_STAGE_HEIGHT_MM} mm · Offline-First · Zero Login
        </p>
      </section>
    </main>
  `;
}
