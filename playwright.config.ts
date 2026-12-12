import process from 'node:process';
import { defineConfig } from '@playwright/test';

const SWIFTSHADER_WEBGL_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
];

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5175',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    launchOptions: {
      args: SWIFTSHADER_WEBGL_ARGS,
    },
  },
  projects: [
    {
      name: 'desktop-1280x800',
      testIgnore: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'ipad-landscape-1024x768',
      testIgnore: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
      },
    },
    {
      name: 'phone-portrait-sm',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 360, height: 800 },
        hasTouch: true,
      },
    },
    {
      name: 'phone-portrait',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      },
    },
    {
      name: 'phone-landscape',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 844, height: 390 },
        hasTouch: true,
      },
    },
    {
      name: 'tablet-portrait',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },
    {
      name: 'tablet-landscape',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      testMatch: /device-usability\.spec\.ts/,
      use: {
        viewport: { width: 1280, height: 800 },
        hasTouch: false,
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5175',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
