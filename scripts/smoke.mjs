import { chromium } from "playwright";
import assert from "node:assert/strict";
const url =
  process.argv[2] || "http://127.0.0.1:8412/offline-shop-visit-tracker/";
const b = await chromium.launch();
try {
  const c = await b.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: "record", size: { width: 390, height: 844 } },
  });
  let p = await c.newPage();
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => console.log(e.message));
  const see = async (text) => p.getByText(text, { exact: true }).waitFor();
  const click = async (text) => p.getByText(text, { exact: true }).click();
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = (name) => p.screenshot({ path: name + ".png" });
  try {
    await p.goto(url);
    await see("Online");
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await delay(900);
    await c.setOffline(true);
    await see("Offline");
    await click("Log new visit");
    await click("Save visit");
    await see("Enter a shop name.");
    await p.getByLabel("Shop name").fill("Willow Market");
    await click("Save visit");
    await see("Choose a visit outcome.");
    await click("Order placed");
    await p.getByLabel("Notes").fill("Deliver two cases on Friday.");
    await click("Save visit");
    await see("Pending");
    await delay(1000);
    await p.reload();
    await see("Willow Market");
    await see("Pending");
    console.log("Offline reload and validation passed");
    await delay(1000);
    await c.setOffline(false);
    await see("Syncing");
    await see("Synced");
    await delay(800);
    await click("Sync demo");
    await click("Fail next sync");
    await click("Log new visit");
    await delay(700);
    await p.getByLabel("Shop name").fill("Juniper Grocers");
    await click("Follow up");
    await p.getByLabel("Notes").fill("Return tomorrow with the sample pack.");
    await p.getByLabel("Notes").blur();
    await shot("form");
    await delay(1100);
    await click("Save visit");
    await see("Failed");
    await shot("today");
    await delay(1500);
    await click("Retry");
    await see("Syncing");
    await p.getByText("Synced", { exact: true }).nth(1).waitFor();
    await delay(1300);
    await p.close();
    p = await c.newPage();
    await p.goto(url);
    await see("Juniper Grocers");
    assert.equal(await p.getByText("Synced", { exact: true }).count(), 2);
    console.log("Reconnection, failure, retry and reopen passed");
    await p.setViewportSize({ width: 1280, height: 850 });
    await shot("desktop");
  } catch (e) {
    console.log((await p.locator("body").innerText()).slice(0, 500));
    await shot("error");
    throw e;
  } finally {
    await c.close();
  }
} finally {
  await b.close();
}
