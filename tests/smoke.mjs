// Smoke test: plays every scenario to the end in a headless browser and
// fails on any page error. Usage:
//   npx http-server . -p 8123 &   (or any static server)
//   node tests/smoke.mjs http://localhost:8123/ [screenshot-dir]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright")); }

const base = process.argv[2] || "http://localhost:8123/";
const shots = process.argv[3];
const browser = await chromium.launch();
const errors = [];
let failed = false;

async function run(viewport, tag) {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", e => errors.push(`${tag}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error") errors.push(`${tag}: ${m.text()}`); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base);
  await page.waitForSelector("#intro:not([hidden]) [data-pick]");
  if (shots) await page.screenshot({ path: `${shots}/${tag}-intro.png` });
  const n = await page.locator("[data-pick]").count();
  for (let i = 0; i < n; i++) {
    await page.click("#introBtn").catch(() => {});
    await page.click(`[data-pick="${i}"]`);
    await page.waitForSelector("#feed .card");
    const total = +(await page.textContent("#stepInfo")).match(/of (\d+)/)[1];
    for (let k = 0; k < total + 1; k++) {
      await page.click("#nextBtn");
      await page.waitForTimeout(80);
    }
    const label = await page.textContent("#nextBtn");
    const pending = await page.locator("#feed .acts:not(.done)").count();
    if (!/scenario|start/i.test(label) || pending) { failed = true; errors.push(`${tag}: scenario ${i} did not finish (${label}, ${pending} pending)`); }
    if (shots) {
      await page.click("#prevBtn"); await page.click("#prevBtn");
      await page.waitForTimeout(100);
      await page.screenshot({ path: `${shots}/${tag}-s${i}.png` });
    }
  }
  // Back/forward and the other tabs
  await page.click('[data-tab="tasks"]');
  if (!(await page.isVisible("#tasksPane .task"))) { failed = true; errors.push(`${tag}: tasks empty`); }
  await page.click('[data-tab="why"]');
  if (shots) await page.screenshot({ path: `${shots}/${tag}-why.png` });
  await page.goto(base + "#operations");
  await page.waitForSelector("#feed .card");
  await page.close();
}

await run({ width: 1440, height: 900 }, "desktop");
await run({ width: 390, height: 844 }, "phone");
await browser.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
if (failed) process.exit(1);
console.log("smoke ok");
