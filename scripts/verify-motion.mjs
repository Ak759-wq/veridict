import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const origin = process.env.BASE_URL || "http://localhost:3002",
  dir = process.env.CAPTURE_DIR || "../work/captures";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: process.env.CI ? ["--no-sandbox"] : [],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  for (const [device, width, height] of [
    ["desktop", 1440, 960],
    ["tablet", 820, 1080],
    ["phone", 390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    for (const page of ["landing", "workspace"]) {
      await p.goto(origin + (page === "landing" ? "/" : "/workspace"));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(1600);
      await p.screenshot({
        path: dir + "/" + device + "-" + page + ".png",
        fullPage: true,
      });
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      if (page === "landing") {
        const dots = () =>
          p
            .locator(".traveler")
            .evaluateAll((list) =>
              list.map((x) => x.getBoundingClientRect().y),
            );
        const a = await dots();
        await p.waitForTimeout(565);
        assert.ok(
          (await dots()).some((y, i) => Math.abs(y - a[i]) > 1),
          "SVG pulses move",
        );
        if (device === "desktop") {
          await btn("Watch Demo").click();
          await p
            .getByRole("dialog")
            .getByText("Resolve competing policies.")
            .waitFor();
          await btn("Close demo").click();
          await p.locator(".story article").last().scrollIntoViewIfNeeded();
          await p.locator(".stick strong").waitFor();
          await p.getByLabel("CGPA", { exact: true }).fill("6.5");
          await btn("Test this grade").click();
          await p.locator(".ineligible").waitFor();
        }
      } else {
        await btn("Expand document").click();
        await p.waitForTimeout(550);
        assert.equal(
          await btn("Expand document").getAttribute("aria-expanded"),
          "false",
        );
        await btn("Expand document").click();
        await btn("Evidence graph").click();
        await p.locator(".react-flow__node").first().waitFor();
        await p.waitForTimeout(550);
        if (device === "desktop")
          await p.screenshot({ path: dir + "/graph.png" });
        await btn("Document").click();
        await p.locator(".paper").waitFor();
        await btn("Evidence").click();
        assert.equal(await p.locator(".doc").count(), 3);
      }
      console.log(device, page, "passed");
    }
  }
  console.log(errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
