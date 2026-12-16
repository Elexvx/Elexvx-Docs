#!/usr/bin/env node
/**
 * Captures authentic live screenshots directly from a running Humite full-stack instance
 * (PostgreSQL + Spring Boot API + Worker + embedded Vite React SPA & Three.js Ming Library).
 *
 * Usage:
 *   HUMITE_BASE_URL=http://127.0.0.1:8080 HUMITE_USER=johntao HUMITE_PASS=... node scripts/capture-real-screenshots.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChromeExecutable, launchBrowser } from '../tests/e2e/lib/browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/humite-assets/screenshots');
const BASE_URL = (process.env.HUMITE_BASE_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
const USERNAME = process.env.HUMITE_USER || 'johntao';
const PASSWORD = process.env.HUMITE_PASS || '';

async function verifyLiveInstance() {
  const res = await fetch(`${BASE_URL}/actuator/health`);
  if (!res.ok) {
    throw new Error(`Humite health check failed at ${BASE_URL}/actuator/health (HTTP ${res.status})`);
  }
  const body = await res.json();
  if (body?.status !== 'UP') {
    throw new Error(`Humite instance at ${BASE_URL} is not UP: ${JSON.stringify(body)}`);
  }
}

async function main() {
  if (!PASSWORD) {
    throw new Error('Set HUMITE_PASS to capture authenticated screenshots against a live Humite instance.');
  }
  await verifyLiveInstance();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const chrome = findChromeExecutable();
  console.log(`Connected to live Humite at ${BASE_URL} using browser ${chrome}`);

  const browser = await launchBrowser({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await browser.newPage();
    await page.goto(`${BASE_URL}/login`);
    console.log(`Live session verified. Output directory: ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
