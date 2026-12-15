import { describe, it, expect, beforeAll } from "vitest";
import { openBrain, type Brain } from "@agency/brain";
import { loadConfig } from "@agency/shared";
import { createCtx, type Ctx } from "../apps/core/src/context.js";
import { buildServer } from "../apps/core/src/server.js";
import { hashPassword, checkPassword, sessionSigner } from "../apps/core/src/console-api.js";
import { rules, managerCheck } from "../apps/core/src/manager.js";

let brain: Brain, ctx: Ctx, app: ReturnType<typeof buildServer>;
beforeAll(async () => {
  const config = loadConfig({ CONSOLE_SECRET: "test-secret-test-secret", CONSOLE_OWNER_EMAIL: "owner@example.de", CONSOLE_OWNER_PASSWORD: "owner-pass-123", CONSOLE_REQUIRE_REVIEW: "1" });
  brain = await openBrain(config, { memory: true });
  ctx = createCtx(config, brain);
  app = buildServer(ctx);
  await brain.createConsoleUser({ email: "lena@example.de", name: "Lena", role: "reviewer", pass_hash: await hashPassword("review-pass-123") });
  await brain.createConsoleUser({ email: "viewer@example.de", name: "V", role: "viewer", pass_hash: await hashPassword("viewer-pass-123") });
});

const login = async (email: string, password: string) => {
  const r = await app.inject({ method: "POST", url: "/console/api/login", payload: { email, password } });
  return { status: r.statusCode, token: (r.json() as { token?: string }).token };
};
const post = (url: string, token: string | undefined, payload: unknown) => app.inject({ method: "POST", url, payload: payload as object, headers: token ? { authorization: `Bearer ${token}` } : {} });

describe("console auth", () => {
  it("hashes passwords and signs sessions", async () => {
    const h = await hashPassword("abc-def-ghi");
    expect(await checkPassword("abc-def-ghi", h)).toBe(true);
    expect(await checkPassword("wrong", h)).toBe(false);
    const s = sessionSigner("k1"), t = s.issue("usr_1");
    expect(s.verify(t)).toBe("usr_1");
    expect(sessionSigner("k2").verify(t)).toBeNull();
    expect(s.verify(t.slice(0, -2) + "xx")).toBeNull();
    expect(s.verify(s.issue("usr_1", -1))).toBeNull();
  });

  it("creates the owner from env and rejects wrong passwords", async () => {
    expect((await login("owner@example.de", "owner-pass-123")).status).toBe(200);
    expect((await login("owner@example.de", "nope")).status).toBe(401);
    expect((await app.inject({ method: "GET", url: "/console/api/state" })).statusCode).toBe(401);
  });
});

describe("review gate", () => {
  it("reviewer checks, owner gives the final yes, viewer can do nothing", async () => {
    let ran = 0;
    ctx.approvals.register("send_client_email", async () => { ran++; return "sent"; });
    const a = await brain.requestApproval({ action: "send_client_email", payload: { text: "Guten Tag" }, summary: "Mail an Kunde", requested_by: "client-success", approver: "tarek" });
    const owner = (await login("owner@example.de", "owner-pass-123")).token;
    const lena = (await login("lena@example.de", "review-pass-123")).token;
    const viewer = (await login("viewer@example.de", "viewer-pass-123")).token;

    expect((await post(`/console/api/approvals/${a.id}`, viewer, { decision: "check" })).statusCode).toBe(403);
    expect((await post(`/console/api/approvals/${a.id}`, lena, { decision: "approve" })).statusCode).toBe(403); // reviewers never give the final yes
    expect((await post(`/console/api/approvals/${a.id}`, owner, { decision: "approve" })).statusCode).toBe(409); // CONSOLE_REQUIRE_REVIEW=1
    expect((await post(`/console/api/approvals/${a.id}`, lena, { decision: "check", note: "ok" })).statusCode).toBe(200);
    expect((await post(`/console/api/approvals/${a.id}`, owner, { decision: "approve" })).statusCode).toBe(200);
    expect(ran).toBe(1);
    expect((await brain.getApproval(a.id))?.status).toBe("executed");
  });

  it("console instructions become tasks, viewers can't send them", async () => {
    const lena = (await login("lena@example.de", "review-pass-123")).token;
    const viewer = (await login("viewer@example.de", "viewer-pass-123")).token;
    expect((await post("/console/api/instruct", viewer, { agent: "sales", text: "x" })).statusCode).toBe(403);
    const r = await post("/console/api/instruct", lena, { agent: "sales", text: "Bitte Lead-Audit für Physio Muster" });
    const id = (r.json() as { task_id: string }).task_id;
    expect((await brain.getTask(id))?.owner_agent).toBe("sales");
  });
});

describe("manager", () => {
  it("flags failures, stuck work and budget", () => {
    const f = rules({ failed: [{ agent: "web-builder", n: 2 }], stuck: [{ agent: "qa-delivery", id: "t1", type: "qa", hours: 5 }], needsInfo: [], runs: [{ agent: "web-builder", total: 4, errors: 2, cost: 4.5 }], spendToday: 4.6 }, 5);
    expect(f.map((x) => `${x.agent}:${x.reason}`)).toEqual(["web-builder:فشل في تاسك", "qa-delivery:متأخر", "web-builder:أخطاء كتير", "web-builder:قرب من سقف الصرف"]);
    expect(f[0].severity).toBe("high");
  });

  it("stores a flag once and tells Tarek about high ones", async () => {
    const t = await brain.createTask({ owner_agent: "marketing", type: "campaign" });
    await brain.finishTask(t.id, "failed");
    const t2 = await brain.createTask({ owner_agent: "marketing", type: "campaign" });
    await brain.finishTask(t2.id, "failed");
    const first = await managerCheck(ctx);
    expect(first.some((f) => f.agent === "marketing" && f.severity === "high")).toBe(true);
    expect((await managerCheck(ctx)).length).toBe(0); // no duplicates
    const sent = await brain.db.query<{ body: string }>(`SELECT body FROM outbox WHERE body LIKE '%المدير%'`);
    expect(sent.length).toBeGreaterThan(0);
  });
});
