import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, db, deedBody, member, resetDb, testEnv, type TestUser } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

const admin = () => member("mod", "admin@test.dev");
const actions = async (who: TestUser) => (await api().get("/v1/admin/actions").set(who.auth).expect(200)).body.items;

describe("admin access", () => {
  it("keeps every admin endpoint behind requireAdmin", async () => {
    const ben = await member("ben");
    const paths = ["/v1/admin/overview", "/v1/admin/users", "/v1/admin/actions", "/v1/admin/reports"];
    for (const path of paths) {
      await api().get(path).expect(401);
      await api().get(path).set(ben.auth).expect(403);
    }
    await api().put(`/v1/admin/users/${ben.id}/admin`).set(ben.auth).expect(403);
    await api().put(`/v1/admin/users/${ben.id}/suspend`).set(ben.auth).expect(403);
  });
});

describe("GET /v1/admin/overview", () => {
  it("counts members, deeds, reports and weekly actives with zero-filled daily series", async () => {
    const mod = await admin();
    const asha = await member("asha");
    const ben = await member("ben");
    await member("cara"); // onboarded but inactive
    const { body: deed } = await api().post("/v1/deeds").set(asha.auth).send(deedBody()).expect(201);
    await api().put(`/v1/deeds/${deed.id}/like`).set(ben.auth).expect(204);
    await api().post("/v1/reports").set(ben.auth).send({ targetType: "DEED", targetId: deed.id, reason: "SPAM" }).expect(202);
    // Someone who signed in but never onboarded: a signup, not a member.
    await api().get("/v1/me").set({ Authorization: "Bearer test:uid-new:new@test.dev" }).expect(200);
    // Old activity outside the window.
    await db.deed.create({
      data: { authorId: asha.id, title: "Long ago", description: "An old deed", category: "community", activityDate: new Date("2026-01-01"), createdAt: new Date("2026-01-01T10:00:00Z") },
    });

    const { body } = await api().get("/v1/admin/overview").set(mod.auth).expect(200);
    expect(body.totals).toEqual({ members: 4, teamAccounts: 0, deeds: 2, openReports: 1 });
    expect(body.weeklyActiveUsers).toBe(2); // asha posted, ben liked
    expect(body.signupsByDay).toHaveLength(30);
    expect(body.deedsByDay).toHaveLength(30);
    const today = new Date().toISOString().slice(0, 10);
    expect(body.signupsByDay.at(-1)).toEqual({ date: today, count: 5 });
    expect(body.deedsByDay.at(-1)).toEqual({ date: today, count: 1 });
    expect(body.deedsByDay.slice(0, -1).every((d: { count: number }) => d.count === 0)).toBe(true);
  });
});

describe("GET /v1/admin/users", () => {
  it("lists people with deed counts, filters and searches without exposing emails", async () => {
    const mod = await admin();
    const asha = await member("asha", "asha.k@test.dev");
    const ben = await member("ben");
    await api().post("/v1/deeds").set(asha.auth).send(deedBody()).expect(201);
    await api().put(`/v1/admin/users/${ben.id}/suspend`).set(mod.auth).expect(204);

    const all = await api().get("/v1/admin/users").set(mod.auth).expect(200);
    expect(all.body.items.map((u: { username: string }) => u.username)).toEqual(["ben", "asha", "mod"]);
    expect(all.body.items[1]).toMatchObject({ id: asha.id, username: "asha", role: "USER", status: "ACTIVE", isTeam: false, onboarded: true, deedCount: 1 });
    expect(JSON.stringify(all.body)).not.toMatch(/@test\.dev|firebaseUid|uid-/);

    const filtered = async (query: string) => (await api().get(`/v1/admin/users?${query}`).set(mod.auth).expect(200)).body.items.map((u: { username: string }) => u.username);
    expect(await filtered("role=ADMIN")).toEqual(["mod"]);
    expect(await filtered("status=SUSPENDED")).toEqual(["ben"]);
    expect(await filtered("q=@ash")).toEqual(["asha"]);
    expect(await filtered("q=asha.k@test.dev")).toEqual(["asha"]); // exact email
    expect(await filtered("q=test.dev")).toEqual([]); // but no partial email search
    expect(await filtered("team=true")).toEqual([]);

    const page = await api().get("/v1/admin/users?limit=2").set(mod.auth).expect(200);
    const next = await api().get(`/v1/admin/users?limit=2&cursor=${page.body.nextCursor}`).set(mod.auth).expect(200);
    expect(next.body.items.map((u: { username: string }) => u.username)).toEqual(["mod"]);
    await api().get("/v1/admin/users?role=OWNER").set(mod.auth).expect(400);
  });
});

describe("admin roles", () => {
  it("grants and removes admin, refusing self-demotion and team accounts, and logs each change", async () => {
    const mod = await admin();
    const asha = await member("asha");

    await api().delete(`/v1/admin/users/${mod.id}/admin`).set(mod.auth).expect(403); // self
    await api().put(`/v1/admin/users/${asha.id}/admin`).set(mod.auth).expect(204);
    await api().put(`/v1/admin/users/${asha.id}/admin`).set(mod.auth).expect(204); // idempotent, not re-logged
    await api().get("/v1/admin/overview").set(asha.auth).expect(200); // asha is an admin now

    await api().delete(`/v1/admin/users/${mod.id}/admin`).set(asha.auth).expect(204); // asha removes mod
    await api().get("/v1/admin/overview").set(mod.auth).expect(403);
    await api().delete(`/v1/admin/users/${asha.id}/admin`).set(asha.auth).expect(403); // asha is the last admin and can't demote herself

    const log = await actions(asha);
    expect(log.map((a: { action: string }) => a.action)).toEqual(["REVOKE_ADMIN", "GRANT_ADMIN"]);
    expect(log[0]).toMatchObject({ actor: { username: "asha" }, targetType: "USER", targetId: mod.id, targetUser: { username: "mod" } });

    await db.user.update({ where: { id: asha.id }, data: { isTeam: true, role: "USER" } });
    await db.user.update({ where: { id: mod.id }, data: { role: "ADMIN" } });
    const res = await api().put(`/v1/admin/users/${asha.id}/admin`).set(mod.auth).expect(409);
    expect(res.body.error.message).toMatch(/Team accounts/);
  });

  it("re-checks the acting admin's own role inside the lock", async () => {
    const mod = await admin();
    const asha = await member("asha");
    // An admin demoted elsewhere (e.g. mid-request) can no longer change roles, so two admins can't race to zero.
    await api().put(`/v1/admin/users/${asha.id}/admin`).set(mod.auth).expect(204);
    await db.user.update({ where: { id: asha.id }, data: { role: "USER" } });
    const res = await api().delete(`/v1/admin/users/${mod.id}/admin`).set(asha.auth);
    expect(res.status).toBe(403);
    expect((await db.user.findUniqueOrThrow({ where: { id: mod.id } })).role).toBe("ADMIN");
  });

  it("answers 404 for unknown people and 400 for bad ids", async () => {
    const mod = await admin();
    await api().put("/v1/admin/users/01900000-0000-7000-8000-000000000000/admin").set(mod.auth).expect(404);
    await api().put("/v1/admin/users/nope/admin").set(mod.auth).expect(400);
  });
});

describe("suspensions", () => {
  it("suspends and restores, refusing self and admins, and logs it", async () => {
    const mod = await admin();
    const asha = await member("asha");
    const ben = await member("ben");
    await api().post("/v1/deeds").set(asha.auth).send(deedBody()).expect(201);

    await api().put(`/v1/admin/users/${mod.id}/suspend`).set(mod.auth).expect(403);
    await api().put(`/v1/admin/users/${asha.id}/suspend`).set(mod.auth).expect(204);
    // Suspended people are locked out of everything, with a code clients can recognise.
    for (const path of ["/v1/me", "/v1/deeds", "/v1/notifications"]) {
      const locked = await api().get(path).set(asha.auth).expect(403);
      expect(locked.body.error.code).toBe("account_suspended");
    }
    await api().post("/v1/deeds").set(asha.auth).send(deedBody()).expect(403);
    expect((await api().get("/v1/deeds").set(ben.auth).expect(200)).body.items).toEqual([]); // and their deeds disappear

    await api().delete(`/v1/admin/users/${asha.id}/suspend`).set(mod.auth).expect(204);
    await api().get("/v1/me").set(asha.auth).expect(200);

    await api().put(`/v1/admin/users/${ben.id}/admin`).set(mod.auth).expect(204);
    await api().put(`/v1/admin/users/${ben.id}/suspend`).set(mod.auth).expect(409);

    expect((await actions(mod)).map((a: { action: string }) => a.action)).toEqual(["GRANT_ADMIN", "UNSUSPEND_USER", "SUSPEND_USER"]);
  });
});

describe("GET /v1/admin/actions", () => {
  it("logs moderation and admin deletions, filters by actor and target, and paginates", async () => {
    const mod = await admin();
    const asha = await member("asha");
    const ben = await member("ben");
    const { body: deed } = await api().post("/v1/deeds").set(asha.auth).send(deedBody({ title: "To be hidden" })).expect(201);
    const { body: other } = await api().post("/v1/deeds").set(asha.auth).send(deedBody({ title: "To be deleted" })).expect(201);
    const { body: comment } = await api().post(`/v1/deeds/${other.id}/comments`).set(ben.auth).send({ text: "rude" }).expect(201);

    await api().post("/v1/reports").set(ben.auth).send({ targetType: "DEED", targetId: deed.id, reason: "FAKE" }).expect(202);
    const report = (await api().get("/v1/admin/reports").set(mod.auth).expect(200)).body.items[0];
    await api().post(`/v1/admin/reports/${report.id}/resolve`).set(mod.auth).send({ action: "hide_deed" }).expect(204);
    await api().delete(`/v1/comments/${comment.id}`).set(mod.auth).expect(204);
    await api().delete(`/v1/deeds/${other.id}`).set(mod.auth).expect(204);
    // Authors removing their own things aren't admin actions.
    const { body: own } = await api().post("/v1/deeds").set(ben.auth).send(deedBody()).expect(201);
    await api().delete(`/v1/deeds/${own.id}`).set(ben.auth).expect(204);

    const log = await actions(mod);
    expect(log.map((a: { action: string }) => a.action)).toEqual(["DELETE_DEED", "DELETE_COMMENT", "RESOLVE_REPORT"]);
    expect(log[0]).toMatchObject({ targetType: "DEED", targetId: other.id, details: { title: "To be deleted" }, targetUser: null });
    expect(log[1]).toMatchObject({ targetType: "COMMENT", details: { text: "rude" } });
    expect(log[2]).toMatchObject({ targetType: "REPORT", targetId: report.id, details: { resolution: "hide_deed", reportedId: deed.id, reportsClosed: 1 } });

    const byTarget = await api().get(`/v1/admin/actions?targetId=${other.id}`).set(mod.auth).expect(200);
    expect(byTarget.body.items).toHaveLength(1);
    const byOtherActor = await api().get(`/v1/admin/actions?actorId=${asha.id}`).set(mod.auth).expect(200);
    expect(byOtherActor.body.items).toEqual([]);
    const first = await api().get("/v1/admin/actions?limit=2").set(mod.auth).expect(200);
    const second = await api().get(`/v1/admin/actions?limit=2&cursor=${first.body.nextCursor}`).set(mod.auth).expect(200);
    expect(second.body.items.map((a: { action: string }) => a.action)).toEqual(["RESOLVE_REPORT"]);
  });

  it("refuses to suspend an admin through a report", async () => {
    const mod = await admin();
    const asha = await member("asha");
    await api().put(`/v1/admin/users/${asha.id}/admin`).set(mod.auth).expect(204);
    await api().post("/v1/reports").set(asha.auth).send({ targetType: "USER", targetId: mod.id, reason: "OTHER" }).expect(202);
    const report = (await api().get("/v1/admin/reports").set(asha.auth).expect(200)).body.items[0];
    await api().post(`/v1/admin/reports/${report.id}/resolve`).set(asha.auth).send({ action: "suspend_user" }).expect(409);
  });
});

describe("pnpm admin:grant", () => {
  const run = (email?: string) =>
    promisify(execFile)("pnpm", ["exec", "tsx", "scripts/admin-grant.ts", ...(email ? [email] : [])], {
      cwd: resolve(__dirname, "../../../packages/database"),
      env: { ...process.env, DATABASE_URL: testEnv.DATABASE_URL },
    });

  it("makes an existing account admin and logs it with no actor", async () => {
    const asha = await member("asha");
    const { stdout } = await run("ASHA@test.dev");
    expect(stdout).toMatch(/is now an admin/);
    const row = await db.user.findUniqueOrThrow({ where: { id: asha.id } });
    expect(row.role).toBe("ADMIN");
    const log = await actions(asha);
    expect(log[0]).toMatchObject({ action: "GRANT_ADMIN", actor: null, targetId: asha.id, details: { via: "cli" } });
  });

  it("fails for unknown emails", async () => {
    await expect(run("ghost@test.dev")).rejects.toMatchObject({ stderr: expect.stringMatching(/No account/) });
    await expect(run()).rejects.toMatchObject({ stderr: expect.stringMatching(/Usage/) });
  });
});
