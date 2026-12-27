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
    expect(res.body.items[0]).toEqual({ id: expect.any(String), username: "asha", name: "Asha Menon", avatarUrl: null, isTeam: false });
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

describe("GET /v1/deeds?sort=trending", () => {
  async function postDeed(user: { auth: { Authorization: string } }, title: string, category = "environment") {
    const res = await api().post("/v1/deeds").set(user.auth).send(deedBody({ title, category })).expect(201);
    return res.body.id as string;
  }
  const titles = (body: { items: { title: string }[] }) => body.items.map((deed) => deed.title);

  it("ranks by likes + comments in the last 7 days, with offset cursors", async () => {
    const asha = await member("asha");
    const fans = await Promise.all(["f_one", "f_two", "f_three"].map((name) => member(name)));
    const quiet = await postDeed(asha, "Quiet deed");
    const liked = await postDeed(asha, "Liked deed");
    const loved = await postDeed(asha, "Loved deed");
    const stale = await postDeed(asha, "Stale deed");
    await postDeed(asha, "No reactions at all");

    await api().put(`/v1/deeds/${quiet}/like`).set(fans[0]!.auth).expect(204);
    for (const fan of fans.slice(0, 2)) await api().put(`/v1/deeds/${liked}/like`).set(fan.auth).expect(204);
    await api().put(`/v1/deeds/${loved}/like`).set(fans[0]!.auth).expect(204);
    await api().post(`/v1/deeds/${loved}/comments`).set(fans[1]!.auth).send({ text: "Lovely!" }).expect(201);
    await api().post(`/v1/deeds/${loved}/comments`).set(fans[2]!.auth).send({ text: "So good" }).expect(201);
    for (const fan of fans) await api().put(`/v1/deeds/${stale}/like`).set(fan.auth).expect(204);
    await db.like.updateMany({ where: { deedId: stale }, data: { createdAt: new Date(Date.now() - 8 * 86_400_000) } });

    const first = await api().get("/v1/deeds?sort=trending&limit=2").expect(200);
    expect(titles(first.body)).toEqual(["Loved deed", "Liked deed"]);
    expect(first.body.nextCursor).toBe("2");
    const second = await api().get(`/v1/deeds?sort=trending&limit=2&cursor=${first.body.nextCursor}`).expect(200);
    expect(titles(second.body)).toEqual(["Quiet deed"]);
    expect(second.body.nextCursor).toBeNull();
  });

  it("applies feed filters and visibility rules", async () => {
    const asha = await member("asha");
    const ravi = await member("ravi");
    const plants = await postDeed(asha, "Plants deed", "environment");
    const books = await postDeed(asha, "Books deed", "education");
    const hidden = await postDeed(ravi, "Ravi deed");
    for (const id of [plants, books]) await api().put(`/v1/deeds/${id}/like`).set(ravi.auth).expect(204);
    await api().put(`/v1/deeds/${hidden}/like`).set(asha.auth).expect(204);

    expect(titles((await api().get("/v1/deeds?sort=trending&category=education").expect(200)).body)).toEqual(["Books deed"]);

    await api().put("/v1/users/ravi/block").set(asha.auth).expect(204);
    await api().delete(`/v1/deeds/${plants}`).set(asha.auth).expect(204);
    expect(titles((await api().get("/v1/deeds?sort=trending").set(asha.auth).expect(200)).body)).toEqual(["Books deed"]);
  });

  it("rejects bad cursors and keeps the default sort unchanged", async () => {
    await api().get("/v1/deeds?sort=trending&cursor=abc").expect(400);
    await api().get("/v1/deeds?sort=trending&cursor=99999999").expect(400);
    await api().get("/v1/deeds?sort=popular").expect(400);
    expect((await api().get("/v1/deeds?sort=trending").expect(200)).body).toEqual({ items: [], nextCursor: null });
  });
});
