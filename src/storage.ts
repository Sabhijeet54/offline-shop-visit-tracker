import storage from "@react-native-async-storage/async-storage";
import { outcomes, type Store, type Visit } from "./queue";
const prefix = "roundbook:v1:";
export const store: Store = {
  async load() {
    const keys = (await storage.getAllKeys()).filter((key) =>
      key.startsWith(prefix),
    );
    return (await storage.multiGet(keys)).map(([key, value]) => {
      const v = JSON.parse(value ?? "null");
      if (
        !v?.id ||
        prefix + v.id !== key ||
        typeof v.shop !== "string" ||
        typeof v.notes !== "string" ||
        !Number.isFinite(v.created) ||
        !outcomes.includes(v.outcome) ||
        !["pending", "failed", "syncing", "synced"].includes(v.status)
      )
        throw Error("Invalid visit");
      return v;
    });
  },
  put: (v) => storage.setItem(prefix + v.id, JSON.stringify(v)),
};
// A separate receipt represents the mock server committing a visit by ID.
export function mockApi(
  db: Pick<typeof storage, "getItem" | "setItem">,
  connected: () => boolean,
  consumed: () => void,
) {
  let fail = false;
  return {
    failNext() {
      fail = true;
    },
    async send(v: Visit) {
      const key = "receipt:" + v.id;
      if (await db.getItem(key)) return;
      await new Promise((resolve) => setTimeout(resolve, 1200));
      if (!connected()) throw Error("Offline");
      if (fail) {
        fail = false;
        consumed();
        throw Error("Mock service unavailable");
      }
      await db.setItem(key, "accepted");
    },
  };
}
