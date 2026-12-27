import { createHash } from "node:crypto";
import { pino } from "pino";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { api, db, member, resetDb, testEnv } from "./helpers";

beforeEach(resetDb);
afterAll(() => db.$disconnect());

describe("POST /v1/uploads/sign", () => {
  it("signs an upload into the member's own folder", async () => {
    const asha = await member("asha");
    const before = Math.floor(Date.now() / 1000);
    const res = await api().post("/v1/uploads/sign").set(asha.auth).send({ kind: "deeds" }).expect(200);

    expect(res.body).toMatchObject({
      uploadUrl: "https://api.cloudinary.com/v1_1/test-cloud/image/upload",
      cloudName: "test-cloud",
      allowedFormats: ["jpg", "png", "webp", "heic"],
      maxFileBytes: 10 * 1024 * 1024,
      expiresIn: 3600,
      params: {
        api_key: "test-key",
        asset_folder: `gd/users/${asha.id}/deeds`,
        public_id_prefix: `gd/users/${asha.id}/deeds`,
        allowed_formats: "jpg,png,webp,heic",
        transformation: "c_limit,f_jpg,h_2048,w_2048",
      },
    });
    const { timestamp, signature } = res.body.params;
    expect(timestamp).toBeGreaterThanOrEqual(before);

    // Independently recompute Cloudinary's signature: sorted params + secret, SHA-1.
    const folder = `gd/users/${asha.id}/deeds`;
    const payload = `allowed_formats=jpg,png,webp,heic&asset_folder=${folder}&public_id_prefix=${folder}&timestamp=${timestamp}&transformation=c_limit,f_jpg,h_2048,w_2048`;
    expect(signature).toBe(createHash("sha1").update(`${payload}test-secret`).digest("hex"));
    expect(res.body.params).not.toHaveProperty("folder"); // not allowed in dynamic folder mode
    expect(JSON.stringify(res.body)).not.toContain("test-secret");
    expect(JSON.stringify(res.body)).not.toContain(asha.uid); // photo URLs are public
  });

  it("uses a folder and public id prefix per kind", async () => {
    const asha = await member("asha");
    for (const kind of ["avatar", "cover"]) {
      const res = await api().post("/v1/uploads/sign").set(asha.auth).send({ kind }).expect(200);
      expect(res.body.params.asset_folder).toBe(`gd/users/${asha.id}/${kind}`);
      expect(res.body.params.public_id_prefix).toBe(`gd/users/${asha.id}/${kind}`);
    }
  });

  it("rejects unknown kinds, guests and people who haven't onboarded", async () => {
    const asha = await member("asha");
    await api().post("/v1/uploads/sign").set(asha.auth).send({ kind: "../other" }).expect(400);
    await api().post("/v1/uploads/sign").send({ kind: "deeds" }).expect(401);
    const res = await api()
      .post("/v1/uploads/sign")
      .set({ Authorization: "Bearer test:uid-new:new@test.dev" })
      .send({ kind: "deeds" })
      .expect(403);
    expect(res.body.error.code).toBe("onboarding_required");
  });

  it("answers 503 when Cloudinary isn't configured", async () => {
    const asha = await member("asha");
    const unconfigured = createApp({
      env: { ...testEnv, CLOUDINARY_API_SECRET: undefined },
      db,
      logger: pino({ level: "silent" }),
      verifier: { verify: async () => ({ uid: asha.uid, email: "asha@test.dev", emailVerified: true }) },
    });
    const res = await request(unconfigured).post("/v1/uploads/sign").set(asha.auth).send({ kind: "deeds" }).expect(503);
    expect(res.body.error.code).toBe("unavailable");
  });
});
