import type { Request, Response } from "express";
import { businessService } from "../services/business.service.ts";
import { messageService } from "../services/message.service.ts";
import { activitySchema, businessPatchSchema, businessQuerySchema, businessSchema, contactSchema, idParam, importSchema, messageSchema } from "../validation/schemas.ts";

export const businessController = {
  async search(req: Request, res: Response) { res.json(await businessService.search(businessQuerySchema.parse(req.query))); },
  async export(req: Request, res: Response) {
    const csv = await businessService.exportCsv(businessQuerySchema.parse(req.query));
    res.type("text/csv; charset=utf-8").attachment(`biznese-${new Date().toISOString().slice(0, 10)}.csv`).send(csv);
  },
  async pipeline(_req: Request, res: Response) { res.json(await businessService.pipeline()); },
  async detail(req: Request, res: Response) { res.json(await businessService.detail(idParam.parse(req.params.id))); },
  async create(req: Request, res: Response) { res.status(201).json(await businessService.create(businessSchema.parse(req.body), req.user)); },
  async update(req: Request, res: Response) {
    res.json(await businessService.update(idParam.parse(req.params.id), businessPatchSchema.parse(req.body), req.user));
  },
  async import(req: Request, res: Response) { res.json(await businessService.import(importSchema.parse(req.body).rows, req.user)); },
  async addContact(req: Request, res: Response) {
    res.status(201).json(await businessService.addContact(idParam.parse(req.params.id), contactSchema.parse(req.body)));
  },
  async messages(req: Request, res: Response) { res.json(await messageService.forStaff(idParam.parse(req.params.id))); },
  async sendMessage(req: Request, res: Response) {
    await messageService.fromStaff(idParam.parse(req.params.id), messageSchema.parse(req.body).text, req.user);
    res.status(201).json({ ok: true });
  },
  async addActivity(req: Request, res: Response) {
    res.status(201).json(await businessService.addActivity(idParam.parse(req.params.id), activitySchema.parse(req.body), req.user));
  },
};
