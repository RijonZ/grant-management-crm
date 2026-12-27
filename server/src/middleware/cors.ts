import cors from "cors";
import { config } from "../config.ts";
import { HttpError } from "../domain/errors.ts";

/** Kërkesat pa Origin (p.sh. curl) kalojnë; shfletuesi e dërgon atë për çdo kërkesë nga një faqe tjetër. */
export const corsPolicy = cors({
  origin: (origin, done) =>
    !origin || config.CORS_ORIGINS.includes(origin) ? done(null, true) : done(new HttpError(403, "Origjina nuk lejohet.")),
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH"],
  allowedHeaders: ["Content-Type"],
});
