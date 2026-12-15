import { describe, it, expect, beforeAll } from "vitest";
import { openBrain, type Brain } from "@agency/brain";
import { loadConfig } from "@agency/shared";

let brain: Brain;
beforeAll(async () => { brain = await openBrain(loadConfig({}), { memory: true }); });

describe("brain", () => {
  it("queues and claims tasks by priority", async () => {
    await brain.createTask({ owner_agent: "inbox", type: "triage", priority: 5 });
    const urgent = await brain.createTask({ owner_agent: "sales", type: "audit", priority: 1 });
    const t = await brain.claimNextTask();
    expect(t?.id).toBe(urgent.id);
    expect(t?.status).toBe("running");
    await brain.finishTask(t!.id, "done", { ok: true });
    expect((await brain.getTask(t!.id))?.status).toBe("done");
  });

  it("filters claim by agent", async () => {
    const t = await brain.claimNextTask(["web-builder"]);
    expect(t).toBeNull();
  });

  it("approval can only be decided once", async () => {
    const a = await brain.requestApproval({ action: "publish_preview", payload: { x: 1 }, summary: "test", requested_by: "qa-delivery", approver: "tarek" });
    expect((await brain.decideApproval(a.id, "approved", "tarek"))?.status).toBe("approved");
    expect(await brain.decideApproval(a.id, "rejected", "tarek")).toBeNull();
  });

  it("numbers deliveries and tracks spend", async () => {
    const p = await brain.createProject({ type: "landing_page", brief: {} });
    expect(await brain.createDelivery(p.id)).toBe("DEL-001");
    expect(await brain.createDelivery(p.id)).toBe("DEL-002");
    await brain.recordRun({ agent: "web-builder", mode: "mock", status: "ok", cost_usd: 0.25 });
    expect(await brain.spendTodayUsd()).toBeCloseTo(0.25);
    const s = await brain.snapshot();
    expect(s.pendingApprovals).toBe(0);
  });
});
