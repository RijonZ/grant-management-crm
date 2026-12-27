import { z } from "zod";

/** I vetmi vend që lexon process.env. Serveri nuk niset me konfigurim të mangët. */
const schema = z.object({
  DATABASE_URL: z.string().startsWith("postgresql://"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),
  CORS_ORIGINS: z.string().min(1).transform((v) => v.split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean)),
  PORT: z.coerce.number().int().positive().default(4100),
  NODE_ENV: z.string().default("development"),
}).refine((c) => c.JWT_ACCESS_SECRET !== c.JWT_REFRESH_SECRET, { path: ["JWT_REFRESH_SECRET"], message: "duhet të jetë i ndryshëm" });

const parsed = schema.safeParse(process.env);
// Shfaqen vetëm emrat e variablave, kurrë vlerat.
if (!parsed.success)
  throw new Error(`Kontrollo në server/.env: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}. Ndihmë: node scripts/setup-env.mjs`);
export const config = parsed.data;
