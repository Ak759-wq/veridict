import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: process.env.CI ? ["--no-sandbox"] : [],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 950 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  const go = async (route) => {
    await p.goto(base + route);
    await p.waitForTimeout(700);
  };
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  await go("/workspace");
  await button("Run analysis");
  await p.locator(".verdict.eligible").waitFor();
  await p.locator(".chip").last().click();
  await p.locator(".paper").getByText("D5").waitFor();
  await button("Edit");
  await p.getByLabel("Document text").fill("Asha has 1 active backlog.");
  await button("Done");
  await button("Run analysis");
  await p.locator(".verdict.ineligible").waitFor();
  await p.locator(".graphlink").click();
  await p.locator(".react-flow__node").first().click();
  await p.getByText("Inspect in workspace").click();
  await p.locator(".verdict.ineligible").waitFor();
  console.log("Citation, editing, decision change, graph and state passed");
  await go("/counterfactual");
  for (let i = 0; i < 6; i++) {
    await p.getByLabel("Scenario").selectOption(String(i));
    await button("Compare decisions");
    await p.getByText("Decision changed.", { exact: false }).waitFor();
    console.log("scenario", i, await p.locator(".verdict").allTextContents());
  }
  await go("/docs");
  await button("Send request");
  await p.getByText(/HTTP 200/).waitFor();
  await go("/evaluation");
  await button("Run batch");
  await p.getByText(/100\/100/).waitFor({ timeout: 90000 });
  console.log(await p.locator(".stats").innerText());
  assert.match(await p.locator(".stats").innerText(), /100.0 \/ 100/);
  for (const width of [390, 1150]) {
    await p.setViewportSize({ width, height: 900 });
    for (const path of [
      "/",
      "/docs",
      "/evaluation",
      "/counterfactual",
      "/evidence",
    ]) {
      await go(path);
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth),
        width,
        path,
      );
      assert.equal(
        await p.evaluate(
          () =>
            document.querySelector(".frame").scrollWidth >
            document.querySelector(".frame").clientWidth + 1,
        ),
        false,
        path,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log("Responsive width checks passed");
} finally {
  await browser.close();
}
