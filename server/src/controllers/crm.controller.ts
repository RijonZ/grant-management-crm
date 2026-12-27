import type { Request, Response } from "express";
import { notificationService } from "../services/notification.service.ts";
import { markReadSchema } from "../validation/schemas.ts";

export const notificationController = {
  async list(req: Request, res: Response) { res.json(await notificationService.list(req.user)); },
  async markRead(req: Request, res: Response) {
    await notificationService.markRead(req.user, markReadSchema.parse(req.body).upToId);
    res.json({ ok: true });
  },
};
