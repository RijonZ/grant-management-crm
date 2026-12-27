import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../domain/errors.ts";
import { isMissingRecord, isUniqueViolation } from "../repositories/db.ts";

export const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const send = (status: number, error: string) => void res.status(status).json({ error });
  if (err instanceof HttpError) return send(err.status, err.message);
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    // Mesazhet tona janë shqip; ato të paracaktuara të zod zëvendësohen.
    const own = issue && !/^(Invalid|Too|Expected|Unrecognized)/.test(issue.message);
    return send(400, own ? issue.message : `Vlera nuk është e vlefshme: ${issue?.path.join(".") || "të dhënat"}`);
  }
  if (isUniqueViolation(err)) return send(409, "Ekziston tashmë një regjistrim me këto të dhëna.");
  if (isMissingRecord(err)) return send(404, "Regjistrimi nuk u gjet.");
  if (typeof err?.status === "number" && err.status < 500) return send(err.status, "Kërkesa nuk është e vlefshme.");
  console.error(err);
  send(500, "Ndodhi një gabim. Provo përsëri.");
};
