import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, db, deedBody, member, resetDb } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

const usernames = (body: { items: { username: string }[] }) => body.items.map((user) => user.username);

describe("GET /v1/users?q=", () => {
  it("finds onboarded people by username or name, case-insensitively", async () => {
    const asha = await member("asha");
    await member("ashwin");
    await member("ravi");
    await api().patch("/v1/me").set(asha.auth).send({ name: "Asha Menon" }).expect(200);
    // Signed in but never onboarded: must not show up.
    await api().get("/v1/me").set({ Authorization: "Bearer test:uid-ghost:ash@test.dev" }).expect(200);

    const res = await api().get("/v1/users?q=ASH").expect(200);
    expect(usernames(res.body)).toEqual(["asha", "ashwin"]);
    expect(res.body.items[0]).toEqual({ id: expect.any(String), username: "asha", name: "Asha Menon", avatarUrl: null });
    expect(res.body.items[0]).not.toHaveProperty("email");

    expect(usernames((await api().get("/v1/users?q=menon").expect(200)).body)).toEqual(["asha"]);
    expect(usernames((await api().get("/v1/users?q=@ravi").expect(200)).body)).toEqual(["ravi"]);
  });

  it("paginates alphabetically with a cursor", async () => {
    for (const name of ["sam_c", "sam_a", "sam_b"]) await member(name);
    const first = await api().get("/v1/users?q=sam&limit=2").expect(200);
    expect(usernames(first.body)).toEqual(["sam_a", "sam_b"]);
    const second = await api().get(`/v1/users?q=sam&limit=2&cursor=${first.body.nextCursor}`).expect(200);
    expect(usernames(second.body)).toEqual(["sam_c"]);
    expect(second.body.nextCursor).toBeNull();
  });

  it("hides blocked people both ways and suspended people", async () => {
    const asha = await member("asha");
    const ravi = await member("ravi");
    await member("rani");
    await api().put("/v1/users/ravi/block").set(asha.auth).expect(204);

    expect(usernames((await api().get("/v1/users?q=ra").set(asha.auth).expect(200)).body)).toEqual(["rani"]);
    expect(usernames((await api().get("/v1/users?q=asha").set(ravi.auth).expect(200)).body)).toEqual([]);

    await db.user.update({ where: { username: "rani" }, data: { status: "SUSPENDED" } });
    expect(usernames((await api().get("/v1/users?q=ra").expect(200)).body)).toEqual(["ravi"]);
  });

  it("requires a search term", async () => {
    await api().get("/v1/users").expect(400);
    await api().get("/v1/users?q=%20@%20").expect(400);
  });
});

describe("GET /v1/users/suggested", () => {
  async function postDeeds(user: { auth: { Authorization: string } }, count: number) {
    for (let i = 0; i < count; i++) await api().post("/v1/deeds").set(user.auth).send(deedBody()).expect(201);
  }

  it("ranks people by deeds in the last 30 days, then fills with the newest members", async () => {
    const asha = await member("asha");
    const ravi = await member("ravi");
    const meera = await member("meera");
    await member("quiet_one");
    await member("newest");
    await postDeeds(ravi, 1);
    await postDeeds(meera, 3);
    await postDeeds(asha, 2);
    // Meera's oldest deed falls outside the window.
    const oldest = await db.deed.findFirstOrThrow({ where: { author: { username: "meera" } }, orderBy: { createdAt: "asc" } });
    await db.deed.update({ where: { id: oldest.id }, data: { createdAt: new Date(Date.now() - 31 * 86_400_000) } });

    const res = await api().get("/v1/users/suggested?limit=4").set(asha.auth).expect(200);
    expect(res.body.items.map((u: { username: string; recentDeeds: number }) => [u.username, u.recentDeeds])).toEqual([
      ["meera", 2],
      ["ravi", 1],
      ["newest", 0],
      ["quiet_one", 0],
    ]);
    expect(res.body.nextCursor).toBeNull();
  });

  it("skips self, people already followed, blocked people and deleted deeds", async () => {
    const asha = await member("asha");
    const ravi = await member("ravi");
    const meera = await member("meera");
    const sam = await member("sam");
    await postDeeds(asha, 1);
    await postDeeds(ravi, 1);
    await postDeeds(meera, 1);
    await postDeeds(sam, 2);
    await api().put("/v1/users/ravi/follow").set(asha.auth).expect(204);
    await api().put("/v1/users/asha/block").set(meera.auth).expect(204);
    await db.deed.updateMany({ where: { author: { username: "sam" } }, data: { deletedAt: new Date() } });

    const res = await api().get("/v1/users/suggested").set(asha.auth).expect(200);
    expect(res.body.items.map((u: { username: string; recentDeeds: number }) => [u.username, u.recentDeeds])).toEqual([
      ["sam", 0],
    ]);
  });

  it("works for guests and caps the limit", async () => {
    const asha = await member("asha");
    await postDeeds(asha, 1);
    const res = await api().get("/v1/users/suggested").expect(200);
    expect(usernames(res.body)).toEqual(["asha"]);
    await api().get("/v1/users/suggested?limit=21").expect(400);
  });

  it("reserves the username", async () => {
    await api()
      .post("/v1/me/onboarding")
      .set({ Authorization: "Bearer test:uid-s:s@test.dev" })
      .send({ username: "suggested", name: "S" })
      .expect(400);
  });
});
