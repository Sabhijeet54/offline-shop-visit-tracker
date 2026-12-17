# Roundbook · Offline shop visit tracker

Log a shop visit in the field, close the app without a signal and pick up where you left off. Built with React Native, Expo SDK 54 and TypeScript.

**[Open the live demo](https://sabhijeet54.github.io/offline-shop-visit-tracker/)** · [Automated checks](https://github.com/Sabhijeet54/offline-shop-visit-tracker/actions/workflows/check.yml)

[Watch the 14-second browser recording](docs/demo.mp4) of offline entry, reconnection and manual retry.

| Today’s visits | Log new visit |
| --- | --- |
| <img src="docs/today.png" width="300" alt="Two visits with synced and failed states"> | <img src="docs/form.png" width="300" alt="Form with shop, outcome and notes"> |

## Run locally

Use Node.js 22 and npm. From a fresh clone, run `npm ci && npm run web`. For mobile development, install dependencies with `npm ci`, then run one of the following.

| Command | Target |
| --- | --- |
| `npm start` | Metro and QR code for a compatible Expo Go client |
| `npm run android` | Android emulator or connected Android device |
| `npm run ios` | iOS Simulator on macOS with Xcode |
| `npm run build` | Static web app in `dist/` for root hosting |
| `PAGES=1 npm run build` | Static app under `/offline-shop-visit-tracker/` for GitHub Pages |

Use an SDK 54 compatible client. A native development build can also be created with `npx expo run:android` or `npx expo run:ios` using the corresponding native toolchain. No backend, credentials or environment secrets are required.

## Try the two recovery paths

1. Open the production demo online and allow its service worker to finish installing. Switch the browser offline. Log a visit, choose an outcome and save. Reload while offline. The visit should still say **Pending**. Reconnect to see **Syncing** and **Synced**.
2. While online, open **Sync demo**, choose **Fail next sync** and log another visit. The card shows **Failed** with the saved details. Tap **Retry**, or go offline and reconnect. The same card updates without a second visit.

The production web build caches its HTML and JavaScript over HTTPS or localhost. Metro development sessions need a reachable development server for cold starts. Data belongs to the current device or browser origin. Use fictional data and one tab at a time.

## How it works

- [App.tsx](App.tsx) switches between the form and today's list. The device's local date determines which visits appear. Older unsynced visits stay accessible until accepted. NetInfo observes native connectivity. Web uses browser online and offline events.
- [Form.tsx](src/Form.tsx) requires a nonblank shop and one of four outcomes. Notes are optional. A synchronous lock guards repeated taps. A failed local write leaves the draft open. Expo ImagePicker uses the native camera or a browser file picker.
- [storage.ts](src/storage.ts) stores each visit under its UUID in AsyncStorage. A save must complete before the queue shows or uploads the visit. Small photos are stored inline so they survive temporary camera files being removed.
- [queue.ts](src/queue.ts) drains oldest first with a single worker. Each transition is written before the UI refreshes. A lost connection puts work back in pending. A simulated server rejection leaves it failed and allows later visits to proceed. Each failed ID gets one attempt per connection cycle, with explicit retry or restart also allowing another attempt.
- If the app closes mid-request, the next start treats **Syncing** as **Pending**. The fake endpoint keeps a separate receipt keyed by visit ID. If the receipt was written before the app closed, replay acknowledges the same ID. This models an idempotent server without sending visit data anywhere.

## Verification

Run `npm run typecheck && npm run lint && npm test`. The Node tests inject storage and upload functions to cover validation, restart, concurrent saves, interrupted uploads, failed writes, manual retry and reconnects.

The [CI workflow](.github/workflows/check.yml) builds a production site and runs Chromium at a phone viewport, then checks desktop rendering. It records the flow and uploads a preview artifact. A second test closes Chromium completely and launches a new offline process using the same profile. To repeat locally, install Chromium with `npx playwright install chromium`, serve the production build and run the following from the repository root, substituting the served URL if necessary.

```sh
node scripts/smoke.mjs http://localhost:8080/
node scripts/restart.mjs http://localhost:8080/
```

The restart test uses the first test's form screenshot as a small, synthetic attachment.

## Limits and next step

This is a foreground queue with a local mock API. It cannot sync while the app is closed. The connectivity indicator reflects the device signal and cannot guarantee server reachability. AsyncStorage is unencrypted, loads all visits on startup and is subject to device or browser quotas. Photos are capped at roughly 900 KB before base64 encoding. Clearing app or site storage removes the data. Native bundles were exported, but camera hardware and native restart behavior still need device testing.

For production, I would replace the mock with an authenticated endpoint that atomically upserts visits by UUID. That would keep retries safe across devices even when a server commits a visit and the response is lost.
