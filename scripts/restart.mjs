// A fresh browser process with the same profile must open the app offline.
import { chromium } from "playwright";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const profile = await mkdtemp(join(tmpdir(), "roundbook-"));
const url =
  process.argv[2] || "http://127.0.0.1:8412/offline-shop-visit-tracker/";
let context;
try {
  context = await chromium.launchPersistentContext(profile);
  const first = await context.newPage();
  await first.goto(url);
  await first.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await first.getByText("Offline", { exact: true }).waitFor();
  await first.getByText("Log new visit").click();
  await first.getByLabel("Shop name").fill("Cedar Corner");
  await first.getByText("No order", { exact: true }).click();
  const picker = first.waitForEvent("filechooser");
  await first.getByText("Add shop photo").click();
  await (await picker).setFiles("form.png");
  await first.getByText("Remove photo").waitFor();
  await first.getByText("Save visit").click();
  await first.getByText("Pending", { exact: true }).waitFor();
  await context.close();
  context = await chromium.launchPersistentContext(profile, { offline: true });
  const reopened = await context.newPage();
  await reopened.goto(url);
  await reopened.getByText("Cedar Corner").waitFor();
  await reopened.getByText("Pending", { exact: true }).waitFor();
  await reopened.getByLabel("Shop photo").waitFor();
  await context.setOffline(false);
  await reopened.getByText("Synced", { exact: true }).waitFor();
  console.log(
    "Photo and pending visit survived offline browser restart and synced on reconnect",
  );
} finally {
  await context?.close();
  await rm(profile, { recursive: true, force: true });
}
