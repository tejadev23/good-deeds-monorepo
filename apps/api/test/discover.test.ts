import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, db, member, resetDb } from "./helpers";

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
