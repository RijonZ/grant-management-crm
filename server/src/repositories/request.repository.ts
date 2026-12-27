import type { RequestStatusInput, ServiceRequestInput } from "../validation/schemas.ts";
import { db } from "./db.ts";

export const requestRepository = {
  listForBusiness: (businessId: number) => db.serviceRequest.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
  setStatus: (id: number, status: RequestStatusInput) => db.serviceRequest.update({ where: { id }, data: { status } }),
  createWithActivity: async (businessId: number, userId: number, data: ServiceRequestInput, summary: string) => (await db.$transaction([
    db.serviceRequest.create({ data: { ...data, businessId } }),
    db.activity.create({ data: { businessId, userId, type: "SYSTEM", summary } }),
  ]))[0],
};
