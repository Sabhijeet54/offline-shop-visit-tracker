import test from "node:test";
import assert from "node:assert/strict";
import { setImmediate as tick } from "node:timers/promises";
import { VisitQueue, validate, type Visit } from "../src/queue";
const visit: Visit = {
  id: "first",
  created: 1,
  shop: "Market",
  outcome: "Follow up",
  notes: "",
  status: "pending",
};
function setup() {
  const disk = new Map<string, Visit>();
  const sent: string[] = [];
  let fail = false;
  const store = {
    load: async () => Array.from(disk.values()),
    put: async (v: Visit) => {
      disk.set(v.id, v);
    },
  };
  const create = () =>
    new VisitQueue(
      store,
      async (v) => {
        sent.push(v.id);
        if (fail) throw Error();
      },
      () => {},
      () => assert.fail("storage error"),
    );
  return {
    disk,
    sent,
    create,
    store,
    offline: (value: boolean) => {
      fail = value;
    },
  };
}
test("a local save survives restart and drains on connection", async () => {
  const { create, sent, disk } = setup();
  const q = create();
  await q.start();
  await q.add(visit);
  assert.equal(disk.get("first")?.status, "pending");
  assert.deepEqual(sent, []);
  const next = create();
  await next.start();
  next.connect(true);
  await tick();
  assert.equal(disk.get("first")?.status, "synced");
  assert.deepEqual(sent, ["first"]);
});
for (const mode of ["manual", "reconnect"]) {
  test(
    mode + " retry after failure, no hot loop or duplicate sends",
    async () => {
      const { create, offline, sent } = setup();
      const q = create();
      await q.start();
      q.connect(true);
      offline(true);
      await q.add(visit);
      await tick();
      assert.equal(q.rows[0].status, "failed");
      q.connect(true);
      await tick();
      assert.equal(sent.length, 1);
      offline(false);
      if (mode === "manual") {
        q.retry("first");
        q.retry("first");
      } else {
        q.connect(false);
        q.connect(true);
      }
      await tick();
      q.retry("first");
      q.connect(false);
      q.connect(true);
      await tick();
      assert.equal(q.rows[0].status, "synced");
      assert.deepEqual(sent, ["first", "first"]);
    },
  );
}
test("recover in-flight, skip acknowledged, handle concurrent saves", async () => {
  const { disk, sent, create } = setup();
  disk.set("first", { ...visit, status: "syncing" });
  disk.set("old", { ...visit, id: "old", status: "synced" });
  const q = create();
  await q.start();
  q.connect(true);
  await Promise.all(["second", "third"].map((id) => q.add({ ...visit, id })));
  await tick();
  assert.deepEqual(sent, ["first", "second", "third"]);
});
test("a rejected save is never sent", async () => {
  const { create, sent, store } = setup();
  store.put = async () => {
    throw Error("disk full");
  };
  const q = create();
  await q.start();
  q.connect(true);
  await assert.rejects(q.add(visit));
  assert.deepEqual(sent, []);
  assert.deepEqual(q.rows, []);
});
test("validate trimmed shop and known outcome", () => {
  assert.ok(validate("   ", "Follow up"));
  assert.ok(validate("Market", ""));
  assert.equal(validate("Market", "No order"), undefined);
});

test("reconnect while a request is in flight retries once without overlap", async () => {
  const { store } = setup();
  let rejectRequest!: () => void;
  let attempts = 0;
  const q = new VisitQueue(
    store,
    async () => {
      attempts++;
      if (attempts === 1)
        await new Promise<void>((_, reject) => {
          rejectRequest = () => reject(Error("lost connection"));
        });
    },
    () => {},
    () => assert.fail(),
  );
  await q.start();
  q.connect(true);
  await q.add(visit);
  await tick();
  assert.equal(q.rows[0].status, "syncing");
  q.connect(false);
  q.connect(true);
  assert.equal(attempts, 1);
  rejectRequest();
  await tick();
  assert.equal(attempts, 2);
  assert.equal(q.rows[0].status, "synced");
});
