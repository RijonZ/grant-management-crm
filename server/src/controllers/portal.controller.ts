import type { Request, Response } from "express";
import { clientService } from "../services/client.service.ts";
import { partnerService } from "../services/partner.service.ts";
import { clientProfileSchema, idParam, partnerSchema, referralSchema, serviceRequestSchema } from "../validation/schemas.ts";

export const clientController = {
  async overview(req: Request, res: Response) { res.json(await clientService.overview(req.user)); },
  async updateProfile(req: Request, res: Response) { res.json(await clientService.updateProfile(req.user, clientProfileSchema.parse(req.body))); },
  async expressInterest(req: Request, res: Response) {
    await clientService.expressInterest(req.user, idParam.parse(req.params.id));
    res.status(201).json({ ok: true });
  },
  async requestService(req: Request, res: Response) {
    res.status(201).json(await clientService.requestService(req.user, serviceRequestSchema.parse(req.body)));
  },
};

export const partnerController = {
  async list(_req: Request, res: Response) { res.json(await partnerService.list()); },
  async create(req: Request, res: Response) { res.status(201).json(await partnerService.create(partnerSchema.parse(req.body))); },
  async overview(req: Request, res: Response) { res.json(await partnerService.overview(req.user)); },
  async refer(req: Request, res: Response) {
    await partnerService.refer(req.user, referralSchema.parse(req.body));
    res.status(201).json({ ok: true });
  },
};
