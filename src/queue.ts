export const outcomes = [
  "Order placed",
  "Follow up",
  "No order",
  "Shop closed",
] as const;
export type Draft = {
  shop: string;
  outcome: (typeof outcomes)[number];
  notes: string;
  photo?: string;
};
export type Visit = Draft & {
  id: string;
  created: number;
  status: "pending" | "syncing" | "failed" | "synced";
};
export interface Store {
  load(): Promise<Visit[]>;
  put(visit: Visit): Promise<void>;
}
export function validate(shop: string, outcome: string) {
  if (!shop.trim()) return "Enter a shop name.";
  if (!outcomes.some((o) => o === outcome)) return "Choose a visit outcome.";
}

export class VisitQueue {
  rows: Visit[] = [];
  online = false;
  private active = false;
  private ready = false;
  private cycle = 0;
  private attempted = new Set<string>();
  constructor(
    private store: Store,
    private send: (visit: Visit) => Promise<void>,
    private changed: () => void,
    private onError: () => void,
  ) {}
  async start() {
    const rows = await this.store.load();
    this.rows = rows
      .sort((a, b) => b.created - a.created)
      .map((v) => (v.status === "syncing" ? { ...v, status: "pending" } : v));
    this.ready = true;
    this.changed();
    void this.drain();
  }
  connect(value: boolean) {
    if (value === this.online) return;
    this.online = value;
    if (value) {
      this.cycle++;
      this.attempted.clear();
    }
    this.changed();
    void this.drain();
  }
  async add(visit: Visit) {
    if (!this.ready) throw Error("Storage unavailable");
    await this.store.put(visit);
    this.rows = [visit, ...this.rows];
    this.changed();
    void this.drain();
  }
  retry(id: string) {
    if (this.rows.find((v) => v.id === id)?.status !== "failed") return;
    this.attempted.delete(id);
    void this.drain();
  }
  private async update(row: Visit, status: Visit["status"]) {
    const next = { ...row, status };
    await this.store.put(next);
    this.rows = this.rows.map((v) => (v.id === row.id ? next : v));
    this.changed();
  }
  // One consumer. Re-read the queue after every await so new visits are picked up.
  private async drain() {
    if (this.active || !this.ready) return;
    this.active = true;
    try {
      while (this.online) {
        const row = this.rows
          .slice()
          .reverse()
          .find(
            (v) =>
              v.status === "pending" ||
              (v.status === "failed" && !this.attempted.has(v.id)),
          );
        if (!row) break;
        const cycle = this.cycle;
        this.attempted.add(row.id);
        await this.update(row, "syncing");
        let status: Visit["status"] = "synced";
        try {
          if (!this.online) status = "pending";
          else await this.send(row);
        } catch {
          status = this.online && cycle === this.cycle ? "failed" : "pending";
        }
        await this.update(row, status);
      }
    } catch {
      this.onError();
    } finally {
      this.active = false;
    }
  }
}
