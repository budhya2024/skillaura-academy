import type { Config } from "drizzle-kit";

export default {
  schema: "./db/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    connectionString: process.env.DATABASE_URL!,
  } as any,
  verbose: true,
  strict: true,
} satisfies Config;
