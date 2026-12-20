/**
 * DEV ONLY — fills a local database and the Firebase Auth emulator with a few
 * people and deeds so the app isn't empty while developing. Run with
 * `pnpm db:seed` (needs `pnpm emulators` running). Safe to re-run: seed
 * accounts are reused and their deeds recreated.
 *
 * Also creates an admin account (see ADMIN) for testing moderation.
 *
 * Photos: when Cloudinary is configured (apps/api/.env) the seed people get
 * sample photos in their own Cloudinary folders — this uploads to that
 * Cloudinary account. Pass `--no-photos` to skip.
 *
 * Refuses to run in production, against a non-local database, or without the
 * Auth emulator — seed accounts must never exist in a real project.
 */
import "dotenv/config";

import { createPrismaClient, type Category } from "../src/index";
import { cloudinaryConfig, seedPhoto, type SeedPhoto } from "./seed-photos";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const EMULATOR = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
const PASSWORD = "goodseed123";
/** `.test` is reserved for testing, so these addresses can never belong to anyone. */
const EMAIL_DOMAIN = "seed.gooddeeds.test";

function assertSafe() {
  if (process.env.NODE_ENV === "production") throw new Error("db:seed never runs in production.");
  const host = new URL(DATABASE_URL).hostname;
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) throw new Error(`db:seed only runs against a local database (got ${host}).`);
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(EMULATOR)) throw new Error("db:seed only creates accounts in the local Auth emulator.");
}

/** Easy-to-remember admin for local testing. Only ever exists in the Auth emulator. */
const ADMIN = { email: "admin@gmail.com", password: "123456", username: "gd_admin", name: "Admin (dev)" };
const ADMIN_PROFILE = { email: ADMIN.email, username: ADMIN.username, name: ADMIN.name };

interface SeedPerson {
  username: string;
  /** Unsplash photo id for the avatar — scenery, never a real person's face. */
  avatarPhoto: string;
  name: string;
  location: string;
  bio: string;
  interests: Category[];
}

const PEOPLE: SeedPerson[] = [
  { username: "seed_meera", avatarPhoto: "photo-1501854140801-50d01698950b", name: "Meera", location: "Kochi", bio: "Weekend beach cleanups.", interests: ["environment", "community"] },
  { username: "seed_arjun", avatarPhoto: "photo-1506260408121-e353d10b87c7", name: "Arjun", location: "Pune", bio: "Feeding street dogs on my way to work.", interests: ["animals"] },
  { username: "seed_sana", avatarPhoto: "photo-1438786657495-640937046d18", name: "Sana", location: "Bengaluru", bio: "Teaching kids to read on Sundays.", interests: ["education", "humanity"] },
  { username: "seed_dev", avatarPhoto: "photo-1497436072909-60f360e1d4b1", name: "Dev", location: "Delhi", bio: "Food drives with my neighbours.", interests: ["charity", "community"] },
];

/** `photo`: Unsplash photo id from the prototype's free-licence catalogue. */
const DEEDS: { author: string; title: string; description: string; category: Category; daysAgo: number; photo: string; inspiredBy?: number }[] = [
  { author: "seed_meera", title: "Cleaned up the beach near the fort", description: "Six of us picked up four bags of plastic in an hour. Bring gloves next time!", category: "environment", daysAgo: 1, photo: "photo-1758599668949-5118d71838fd" },
  { author: "seed_arjun", title: "Fed the dogs at the bus stop", description: "Started carrying a bag of biscuits — the regulars now wait for me every morning.", category: "animals", daysAgo: 2, photo: "photo-1674802401345-4e6ec9fc2146" },
  { author: "seed_sana", title: "Reading hour at the community library", description: "Eight kids came this week. We read two picture books and drew our favourite scenes.", category: "education", daysAgo: 3, photo: "photo-1455884981818-54cb785db6fc" },
  { author: "seed_dev", title: "Collected rice for the night shelter", description: "Our building gave 40 kg of rice and dal. Dropped it off this evening.", category: "charity", daysAgo: 4, photo: "photo-1593113598332-cd288d649433" },
  { author: "seed_meera", title: "Planted saplings along the canal", description: "Twelve neem saplings, with tree guards from the ward office.", category: "environment", daysAgo: 6, photo: "photo-1542601906990-b4d3fb778b09" },
  { author: "seed_dev", title: "Our own beach cleanup", description: "Saw the fort cleanup and did the same at our end of the beach with my kids.", category: "environment", daysAgo: 0, photo: "photo-1758599669064-89f1ffe5c8d8", inspiredBy: 0 },
];

/** Creates (or reuses) an emulator account and returns its uid. */
async function emulatorAccount(email: string, password = PASSWORD): Promise<string> {
  const base = `http://${EMULATOR}/identitytoolkit.googleapis.com/v1`;
  const call = (path: string) =>
    fetch(`${base}/${path}?key=seed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
  let response = await call("accounts:signUp");
  if (!response.ok) response = await call("accounts:signInWithPassword");
  const body = (await response.json()) as { localId?: string; error?: { message: string } };
  if (!body.localId) {
    throw new Error(`Auth emulator (${email}): ${body.error?.message ?? response.status}. If it exists with another password, delete it in the emulator UI and re-run.`);
  }
  return body.localId;
}

async function main() {
  assertSafe();
  try {
    await fetch(`http://${EMULATOR}/`);
  } catch {
    throw new Error(`The Auth emulator isn't running at ${EMULATOR}. Start it with \`pnpm emulators\`.`);
  }

  const cloudinary = process.argv.includes("--no-photos") ? null : cloudinaryConfig();
  console.log(cloudinary ? `Photos: uploading to Cloudinary cloud "${cloudinary.cloudName}"` : "Photos: skipped (Cloudinary not configured or --no-photos)");
  const photo = async (uid: string, kind: "deeds" | "avatar", name: string, photoId: string): Promise<SeedPhoto | null> =>
    cloudinary ? seedPhoto(cloudinary, uid, kind, name, photoId) : null;

  const db = createPrismaClient(DATABASE_URL);
  try {
    const ids = new Map<string, string>();
    const uids = new Map<string, string>();
    for (const { avatarPhoto, ...person } of PEOPLE) {
      const email = `${person.username}@${EMAIL_DOMAIN}`;
      const firebaseUid = await emulatorAccount(email);
      const avatar = await photo(firebaseUid, "avatar", "avatar", avatarPhoto);
      // Match on email: a reset emulator hands out new uids for the same accounts.
      const data = { ...person, email, firebaseUid, onboardedAt: new Date(), ...(avatar && { avatarUrl: avatar.url }) };
      const user = await db.user.upsert({ where: { email }, update: data, create: data });
      ids.set(person.username, user.id);
      uids.set(person.username, firebaseUid);
    }
    const seedIds = [...ids.values()];

    const adminUid = await emulatorAccount(ADMIN.email, ADMIN.password);
    const adminData = { ...ADMIN_PROFILE, firebaseUid: adminUid, role: "ADMIN" as const, onboardedAt: new Date() };
    await db.user.upsert({ where: { email: ADMIN.email }, update: adminData, create: adminData });

    // Recreate the seed people's deeds and connections from scratch.
    await db.deed.deleteMany({ where: { authorId: { in: seedIds } } });
    await db.follow.deleteMany({ where: { followerId: { in: seedIds } } });

    const created: string[] = [];
    for (const [index, deed] of DEEDS.entries()) {
      const activityDate = new Date(Date.now() - deed.daysAgo * 86_400_000);
      const image = await photo(uids.get(deed.author)!, "deeds", `deed-${index + 1}`, deed.photo);
      const row = await db.deed.create({
        data: {
          authorId: ids.get(deed.author)!,
          title: deed.title,
          description: deed.description,
          category: deed.category,
          activityDate: new Date(activityDate.toISOString().slice(0, 10)),
          createdAt: activityDate,
          inspiredById: deed.inspiredBy === undefined ? null : created[deed.inspiredBy],
          ...(image && { images: { create: [{ ...image, position: 0 }] } }),
        },
      });
      created.push(row.id);
    }

    const [meera, arjun, sana, dev] = seedIds as [string, string, string, string];
    await db.follow.createMany({
      data: [
        { followerId: arjun, followingId: meera },
        { followerId: sana, followingId: meera },
        { followerId: dev, followingId: meera },
        { followerId: meera, followingId: sana },
      ],
    });
    await db.like.createMany({
      data: [arjun, sana, dev].map((userId) => ({ deedId: created[0]!, userId })).concat({ deedId: created[2]!, userId: meera }),
    });
    await db.comment.create({ data: { deedId: created[0]!, authorId: sana, text: "This is wonderful — count me in next time!" } });

    console.log(`Seeded ${PEOPLE.length} people and ${DEEDS.length} deeds (dev only).`);
    console.log(`Sign in with any of: ${PEOPLE.map((p) => `${p.username}@${EMAIL_DOMAIN}`).join(", ")}`);
    console.log(`Password: ${PASSWORD}`);
    console.log(`Admin: ${ADMIN.email} / ${ADMIN.password} (@${ADMIN.username})`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
