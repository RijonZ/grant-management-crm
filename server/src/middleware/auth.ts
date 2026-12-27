import type { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { ACCESS_COOKIE } from "../controllers/auth.controller.ts";
import { HttpError } from "../domain/errors.ts";
import type { SessionUser } from "../domain/roles.ts";
import { authService } from "../services/auth.service.ts";

declare global {
  namespace Express { interface Request { user: SessionUser } }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  req.user = await authService.currentUser(req.cookies[ACCESS_COOKIE] ?? "");
  next();
}
export const requireRole = (roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, "Nuk ke qasje në këtë veprim.");
  next();
};
