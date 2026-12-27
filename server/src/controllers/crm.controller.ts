import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service.ts";
import { grantService } from "../services/grant.service.ts";
import { notificationService } from "../services/notification.service.ts";
import { requestService } from "../services/request.service.ts";
import { taskService } from "../services/task.service.ts";
import { todayService } from "../services/today.service.ts";
import { applicationSchema, checkSchema, criteriaSchema, grantSchema, idParam, markReadSchema, requestPatchSchema, taskPatchSchema, taskSchema } from "../validation/schemas.ts";

export const notificationController = {
  async list(req: Request, res: Response) { res.json(await notificationService.list(req.user)); },
  async markRead(req: Request, res: Response) {
    await notificationService.markRead(req.user, markReadSchema.parse(req.body).upToId);
    res.json({ ok: true });
  },
};

export const dashboardController = {
  async overview(_req: Request, res: Response) { res.json(await dashboardService.overview()); },
  async today(req: Request, res: Response) { res.json(await todayService.overview(req.user)); },
};

export const taskController = {
  async staff(_req: Request, res: Response) { res.json(await taskService.staff()); },
  async list(req: Request, res: Response) { res.json(await taskService.list(req.user)); },
  async create(req: Request, res: Response) { res.status(201).json(await taskService.create(taskSchema.parse(req.body))); },
  async update(req: Request, res: Response) {
    await taskService.update(idParam.parse(req.params.id), taskPatchSchema.parse(req.body), req.user);
    res.json({ ok: true });
  },
};

export const grantController = {
  async list(_req: Request, res: Response) { res.json(await grantService.list()); },
  async detail(req: Request, res: Response) { res.json(await grantService.detail(idParam.parse(req.params.id))); },
  async create(req: Request, res: Response) { res.status(201).json(await grantService.create(grantSchema.parse(req.body))); },
  async update(req: Request, res: Response) { res.json(await grantService.update(idParam.parse(req.params.id), grantSchema.parse(req.body))); },
  async preview(req: Request, res: Response) { res.json(await grantService.preview(criteriaSchema.parse(req.body))); },
  async check(req: Request, res: Response) { res.json(await grantService.check(checkSchema.parse(req.query))); },
  async setApplication(req: Request, res: Response) {
    const { status } = applicationSchema.parse(req.body);
    res.json(await grantService.setApplication(idParam.parse(req.params.id), idParam.parse(req.params.businessId), status, req.user));
  },
};

export const requestController = {
  async setStatus(req: Request, res: Response) {
    res.json(await requestService.setStatus(idParam.parse(req.params.id), requestPatchSchema.parse(req.body).status));
  },
};
