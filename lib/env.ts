import { z } from "zod";

// Env vars are validated lazily so the build doesn't fail when only a subset
// of features are configured. Each subsystem reads its section and throws a
// clear error if its required keys are missing at runtime.

const publicSchema = z.object({
  // Required at runtime, but kept as a soft check so the build doesn't fail in
  // CI before secrets are wired up. Clerk itself will throw a clear error if
  // the key is missing when a request is served.
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().default(""),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.string().min(1).default("/auth/sign-in"),
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.string().min(1).default("/auth/sign-up"),
  NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL: z.string().min(1).default("/dashboard"),
  NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL: z.string().min(1).default("/dashboard"),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url()
    .or(z.literal(""))
    .transform((v) => (v ? v : "http://localhost:3000"))
    .default("http://localhost:3000"),
});

const serverSchema = z.object({
  CLERK_SECRET_KEY: z.string().min(1).optional(),
  CLERK_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_PRICE_TRADER: z.string().min(1).optional(),
  STRIPE_PRICE_PRO: z.string().min(1).optional(),
  DATABASE_URL: z.string().url().optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const publicEnv = publicSchema.parse({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "",
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL,
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL,
  NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL: process.env.NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL,
  NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL: process.env.NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

export const serverEnv = serverSchema.parse({
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  CLERK_WEBHOOK_SECRET: process.env.CLERK_WEBHOOK_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  STRIPE_PRICE_TRADER: process.env.STRIPE_PRICE_TRADER,
  STRIPE_PRICE_PRO: process.env.STRIPE_PRICE_PRO,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  NODE_ENV: process.env.NODE_ENV,
});

/** Throws with a clear error listing the required variables that are missing. */
export function requireEnv<K extends keyof typeof serverEnv>(
  ...keys: K[]
): { [P in K]: NonNullable<(typeof serverEnv)[P]> } {
  const missing = keys.filter((k) => !serverEnv[k]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        `See .env.local.example for the full list.`,
    );
  }
  return keys.reduce(
    (acc, k) => {
      acc[k] = serverEnv[k] as NonNullable<(typeof serverEnv)[K]>;
      return acc;
    },
    {} as { [P in K]: NonNullable<(typeof serverEnv)[P]> },
  );
}

export const features = {
  database: Boolean(serverEnv.DATABASE_URL),
  stripe: Boolean(serverEnv.STRIPE_SECRET_KEY && publicEnv.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
  stripeWebhook: Boolean(serverEnv.STRIPE_WEBHOOK_SECRET),
  clerkWebhook: Boolean(serverEnv.CLERK_WEBHOOK_SECRET),
  email: Boolean(serverEnv.RESEND_API_KEY && serverEnv.RESEND_FROM_EMAIL),
  openai: Boolean(serverEnv.OPENAI_API_KEY),
};
