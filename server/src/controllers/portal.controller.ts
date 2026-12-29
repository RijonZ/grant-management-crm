import type { Request, Response } from "express";
import { clientService } from "../services/client.service.ts";
import { partnerService } from "../services/partner.service.ts";
import { clientProfileSchema, contactSchema, idParam, messageSchema, partnerSchema, referralSchema, serviceRequestSchema } from "../validation/schemas.ts";

export const clientController = {
  async overview(req: Request, res: Response) { res.json(await clientService.overview(req.user)); },
  async updateProfile(req: Request, res: Response) { res.json(await clientService.updateProfile(req.user, clientProfileSchema.parse(req.body))); },
  async addContact(req: Request, res: Response) { res.status(201).json(await clientService.addContact(req.user, contactSchema.parse(req.body))); },
  async updateContact(req: Request, res: Response) {
    res.json(await clientService.updateContact(req.user, idParam.parse(req.params.id), contactSchema.parse(req.body)));
  },
  async removeContact(req: Request, res: Response) {
    await clientService.removeContact(req.user, idParam.parse(req.params.id));
    res.json({ ok: true });
  },
  async messages(req: Request, res: Response) { res.json({ messages: await clientService.messages(req.user), hasClient: true }); },
  async sendMessage(req: Request, res: Response) {
    await clientService.sendMessage(req.user, messageSchema.parse(req.body).text);
    res.status(201).json({ ok: true });
  },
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
