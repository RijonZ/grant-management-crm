import { HttpError } from "../domain/errors.ts";
import { isAdmin, type SessionUser } from "../domain/roles.ts";
import { taskRepository } from "../repositories/task.repository.ts";
import { userRepository } from "../repositories/user.repository.ts";
import type { TaskInput, TaskPatch } from "../validation/schemas.ts";

/** Konsulenti sheh vetëm detyrat e veta; administratori të gjitha. */
const scope = (user: SessionUser) => (isAdmin(user) ? undefined : user.id);

export const taskService = {
  list: (user: SessionUser) => taskRepository.list(scope(user)),
  staff: () => userRepository.listStaff(),
  async create(data: TaskInput) {
    if (!(await userRepository.isStaff(data.assigneeId))) throw new HttpError(400, "Personi përgjegjës duhet të jetë nga stafi.");
    return taskRepository.create(data);
  },
  async update(id: number, patch: TaskPatch, user: SessionUser) {
    if (!(await taskRepository.update(id, patch, scope(user)))) throw new HttpError(404, "Detyra nuk u gjet.");
  },
};
