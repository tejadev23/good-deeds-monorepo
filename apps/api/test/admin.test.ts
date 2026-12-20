import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, db, deedBody, member, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

const REPORT_KEYS = [
  "createdAt",
  "details",
  "id",
  "reason",
  "reporter",
  "reporterId",
  "resolvedAt",
  "resolvedById",
  "status",
  "target",
  "targetId",
  "targetType",
];

describe("GET /v1/admin/reports", () => {
  it("returns report DTOs with a preview of what was reported", async () => {
    const asha = await member("asha");
    const ben = await member("ben");
    const admin = await member("mod", "admin@test.dev");
    const { body: deed } = await api().post("/v1/deeds").set(asha.auth).send(deedBody({ title: "Cleaned the park" })).expect(201);
    const { body: comment } = await api().post(`/v1/deeds/${deed.id}/comments`).set(asha.auth).send({ text: "Join us!" }).expect(201);

    await api().post("/v1/reports").set(ben.auth).send({ targetType: "DEED", targetId: deed.id, reason: "FAKE", details: "Stock photo" }).expect(202);
    await api().post("/v1/reports").set(ben.auth).send({ targetType: "COMMENT", targetId: comment.id, reason: "SPAM" }).expect(202);
    await api().post("/v1/reports").set(ben.auth).send({ targetType: "USER", targetId: asha.id, reason: "HARASSMENT" }).expect(202);

    const res = await api().get("/v1/admin/reports").set(admin.auth).expect(200);
    expect(res.body.nextCursor).toBeNull();
    const [userReport, commentReport, deedReport] = res.body.items; // newest first
    const ashaSummary = { id: asha.id, username: "asha", name: expect.any(String), avatarUrl: null };

    expect(Object.keys(deedReport).sort()).toEqual(REPORT_KEYS);
    expect(deedReport).toMatchObject({
      targetType: "DEED",
      targetId: deed.id,
      target: { label: "Cleaned the park", author: ashaSummary, removed: false },
      reason: "FAKE",
      details: "Stock photo",
      status: "OPEN",
      reporterId: ben.id,
      reporter: { id: ben.id, username: "ben", name: expect.any(String), avatarUrl: null },
      resolvedById: null,
      resolvedAt: null,
    });
    expect(Number.isNaN(Date.parse(deedReport.createdAt))).toBe(false);
    expect(commentReport).toMatchObject({ targetType: "COMMENT", details: null, target: { label: "Join us!", author: ashaSummary, removed: false } });
    expect(userReport).toMatchObject({ targetType: "USER", target: { author: ashaSummary, removed: false } });

    // Never leak private fields of the reporter or the reported person.
    const raw = JSON.stringify(res.body);
    expect(raw).not.toMatch(/firebaseUid|email|uid-asha|uid-ben/);
  });

  it("marks removed targets, drops resolved reports and paginates", async () => {
    const asha = await member("asha");
    const admin = await member("mod", "admin@test.dev");
    const reporters = await Promise.all(["ben", "cara", "dev"].map((name) => member(name)));
    const { body: deed } = await api().post("/v1/deeds").set(asha.auth).send(deedBody()).expect(201);
    for (const reporter of reporters) {
      await api().post("/v1/reports").set(reporter.auth).send({ targetType: "DEED", targetId: deed.id, reason: "SPAM" }).expect(202);
    }

    const first = await api().get("/v1/admin/reports?limit=2").set(admin.auth).expect(200);
    expect(first.body.items).toHaveLength(2);
    const second = await api().get(`/v1/admin/reports?limit=2&cursor=${first.body.nextCursor}`).set(admin.auth).expect(200);
    expect(second.body.items).toHaveLength(1);
    expect(second.body.nextCursor).toBeNull();

    // A deed deleted by its author still shows up, flagged as removed.
    await api().delete(`/v1/deeds/${deed.id}`).set(asha.auth).expect(204);
    const afterDelete = await api().get("/v1/admin/reports").set(admin.auth).expect(200);
    expect(afterDelete.body.items[0].target.removed).toBe(true);

    await api().post(`/v1/admin/reports/${first.body.items[0].id}/resolve`).set(admin.auth).send({ action: "dismiss" }).expect(204);
    const afterResolve = await api().get("/v1/admin/reports").set(admin.auth).expect(200);
    expect(afterResolve.body.items).toEqual([]);
  });

  it("returns a null target when the reported thing is gone", async () => {
    const ben = await member("ben");
    const admin = await member("mod", "admin@test.dev");
    const missing = "01900000-0000-7000-8000-000000000000";
    await api().post("/v1/reports").set(ben.auth).send({ targetType: "DEED", targetId: missing, reason: "OTHER" }).expect(202);
    const res = await api().get("/v1/admin/reports").set(admin.auth).expect(200);
    expect(res.body.items[0]).toMatchObject({ targetId: missing, target: null });
  });

  it("is admin-only", async () => {
    const ben = await member("ben");
    await api().get("/v1/admin/reports").expect(401);
    await api().get("/v1/admin/reports").set(ben.auth).expect(403);
  });
});
