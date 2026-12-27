import cookieParser from "cookie-parser";
import express from "express";
import { HttpError } from "./domain/errors.ts";
import { corsPolicy } from "./middleware/cors.ts";
import { onError } from "./middleware/error.ts";
import { api } from "./routes/index.ts";

export const app = express();
app.disable("x-powered-by");
app.use(corsPolicy);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/api", api);
app.use(() => { throw new HttpError(404, "Nuk u gjet."); });
app.use(onError);
