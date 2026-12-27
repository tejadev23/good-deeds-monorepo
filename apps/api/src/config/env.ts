import { z } from "zod";

const optional = z.string().trim().optional().transform((value) => value || undefined);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().default(4100),
    DATABASE_URL: z.string().min(1),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:3100")
      .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean)),
    FIREBASE_PROJECT_ID: z.string().default("demo-good-deeds"),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().optional(),
    FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().optional(),
    ADMIN_EMAILS: z
      .string()
      .default("")
      .transform((value) => value.split(",").map((email) => email.trim().toLowerCase()).filter(Boolean)),
    // Cloudinary (photos). Optional locally so the API boots without it; required in production.
    CLOUDINARY_CLOUD_NAME: optional,
    CLOUDINARY_API_KEY: optional,
    CLOUDINARY_API_SECRET: optional,
  })
  .refine(
    (env) =>
      env.NODE_ENV !== "production" ||
      Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
    { message: "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required in production" },
  )
  // The emulator accepts unsigned tokens, so anyone could sign in as anyone.
  .refine((env) => env.NODE_ENV !== "production" || (!env.FIREBASE_AUTH_EMULATOR_HOST && !env.FIREBASE_PROJECT_ID.startsWith("demo-")), {
    message: "Production needs a real FIREBASE_PROJECT_ID and no FIREBASE_AUTH_EMULATOR_HOST",
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
