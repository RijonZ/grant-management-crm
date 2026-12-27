import { REQUEST_LABEL } from "../domain/labels.ts";
import { requestRepository } from "../repositories/request.repository.ts";
import type { RequestStatusInput } from "../validation/schemas.ts";
import { notificationService } from "./notification.service.ts";

export const requestService = {
  async setStatus(id: number, status: RequestStatusInput) {
    const request = await requestRepository.setStatus(id, status);
    await notificationService.toClients([request.businessId], "Kërkesa jote u përditësua", `${request.service}: ${REQUEST_LABEL[status]}.`);
    return request;
  },
};
