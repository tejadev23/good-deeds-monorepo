import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, db, deedBody, member, resetDb, testEnv, type TestUser } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

const admin = () => member("mod", "admin@test.dev");

async function createTeam(who: TestUser, username = "gooddeeds_team") {
  const res = await api().post("/v1/admin/team-accounts").set(who.auth).send({ username, name: "Good Deeds Team", bio: "Official account" });
  return res;
}

const actAs = (who: TestUser, teamId: string) => ({ ...who.auth, "X-Act-As": teamId });

describe("POST /v1/admin/team-accounts", () => {
  it("creates an onboarded team account that can never sign in, and logs it", async () => {
    const mod = await admin();
    const res = await createTeam(mod);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ username: "gooddeeds_team", name: "Good Deeds Team", isTeam: true, role: "USER", onboarded: true, deedCount: 0 });
    expect(JSON.stringify(res.body)).not.toMatch(/team\.invalid|team-/);

    const row = await db.user.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(row.firebaseUid).toMatch(/^team-/);
    expect(row.email).toMatch(/@team\.invalid$/);

    const profile = await api().get("/v1/users/gooddeeds_team").expect(200);
    expect(profile.body).toMatchObject({ isTeam: true, bio: "Official account" });

    const log = (await api().get("/v1/admin/actions").set(mod.auth).expect(200)).body.items;
    expect(log[0]).toMatchObject({ action: "CREATE_TEAM_ACCOUNT", targetId: res.body.id, targetUser: { username: "gooddeeds_team", isTeam: true } });

    const listed = await api().get("/v1/admin/users?team=true").set(mod.auth).expect(200);
    expect(listed.body.items.map((u: { username: string }) => u.username)).toEqual(["gooddeeds_team"]);
  });

  it("validates input, refuses taken or reserved usernames and non-admins", async () => {
    const mod = await admin();
    const ben = await member("ben");
    expect((await createTeam(ben)).status).toBe(403);
    expect((await createTeam(mod, "ben")).status).toBe(409);
    expect((await createTeam(mod, "admin")).status).toBe(400);
    await api().post("/v1/admin/team-accounts").set(mod.auth).send({ username: "ok_team" }).expect(400); // name required
  });
});

describe("X-Act-As", () => {
  it("lets an admin post as a team account, shows the Team badge and logs the write", async () => {
    const mod = await admin();
    const asha = await member("asha");
    const team = (await createTeam(mod)).body;

    const me = await api().get("/v1/me").set(actAs(mod, team.id)).expect(200);
    expect(me.body).toMatchObject({ id: team.id, username: "gooddeeds_team", isTeam: true, email: "" });

    const { body: deed } = await api().post("/v1/deeds").set(actAs(mod, team.id)).send(deedBody({ title: "Welcome to Good Deeds" })).expect(201);
    expect(deed.author).toMatchObject({ id: team.id, username: "gooddeeds_team", isTeam: true });
    const feed = await api().get("/v1/deeds").set(asha.auth).expect(200);
    expect(feed.body.items[0].author.isTeam).toBe(true);

    // Logged once the response is sent; reads (GET /me) aren't logged.
    await new Promise((resolve) => setTimeout(resolve, 50));
    const log = (await api().get("/v1/admin/actions").set(mod.auth).expect(200)).body.items;
    expect(log.map((a: { action: string }) => a.action)).toEqual(["ACT_AS", "CREATE_TEAM_ACCOUNT"]);
    expect(log[0]).toMatchObject({
      actor: { username: "mod" },
      targetUser: { username: "gooddeeds_team" },
      details: { method: "POST", path: "/v1/deeds", status: 201 },
    });
  });

  it("uploads go to the team account's own folder and its photos pass the ownership check", async () => {
    const mod = await admin();
    const team = (await createTeam(mod)).body;
    const sign = await api().post("/v1/uploads/sign").set(actAs(mod, team.id)).send({ kind: "deeds" }).expect(200);
    const prefix = sign.body.params.public_id_prefix as string;
    expect(prefix).toMatch(/^gd\/users\/team-[0-9a-f-]+\/deeds$/);

    const storagePath = `${prefix}/abc123`;
    const image = { storagePath, url: `https://res.cloudinary.com/${testEnv.CLOUDINARY_CLOUD_NAME}/image/upload/v1/${storagePath}.jpg` };
    await api().post("/v1/deeds").set(actAs(mod, team.id)).send(deedBody({ images: [image] })).expect(201);
    await api().post("/v1/deeds").set(mod.auth).send(deedBody({ images: [image] })).expect(403); // not the admin's own folder
  });

  it("is refused for non-admins, non-team targets, bad ids, suspended teams and admin routes", async () => {
    const mod = await admin();
    const ben = await member("ben");
    const team = (await createTeam(mod)).body;

    await api().get("/v1/me").set(actAs(ben, team.id)).expect(403);
    await api().get("/v1/me").set(actAs(mod, ben.id)).expect(403); // a real person, not a team account
    await api().get("/v1/me").set(actAs(mod, "not-an-id")).expect(400);
    await api().get("/v1/me").set(actAs(mod, "01900000-0000-7000-8000-000000000000")).expect(403);
    const adminRoute = await api().get("/v1/admin/overview").set(actAs(mod, team.id)).expect(403);
    expect(adminRoute.body.error.message).toMatch(/Stop acting/);

    await api().put(`/v1/admin/users/${team.id}/suspend`).set(mod.auth).expect(204);
    await api().get("/v1/me").set(actAs(mod, team.id)).expect(403);
  });

  it("team accounts can't be made admin", async () => {
    const mod = await admin();
    const team = (await createTeam(mod)).body;
    await api().put(`/v1/admin/users/${team.id}/admin`).set(mod.auth).expect(409);
  });
});
